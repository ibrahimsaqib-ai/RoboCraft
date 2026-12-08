import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getProjectBySlug } from "@/lib/catalog-service";
import { buildMentorSystemPrompt, parseMentorMessages } from "@/lib/mentor";
import { getMentorBackend } from "@/lib/mentor-backend";

/**
 * Streams the Project Mentor's reply as plain text. The project context is
 * loaded here from the slug, never taken from the client.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to chat with the Project Mentor." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = typeof body?.slug === "string" ? body.slug : "";
  if (!slug) {
    return NextResponse.json({ error: "Missing project." }, { status: 400 });
  }

  const parsed = parseMentorMessages(body?.messages);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { project } = await getProjectBySlug(slug);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const backend = getMentorBackend();
  if (!backend) {
    return NextResponse.json(
      { error: "The Project Mentor isn't connected to an AI model yet. Check back soon." },
      { status: 503 }
    );
  }

  const chunks = backend.streamReply({
    system: buildMentorSystemPrompt(project),
    messages: parsed.messages,
    signal: request.signal,
  });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await chunks.next();
        if (done) {
          controller.close();
        } else {
          controller.enqueue(encoder.encode(value));
        }
      } catch (err) {
        console.error("Mentor stream failed:", err);
        controller.error(err);
      }
    },
    async cancel() {
      await chunks.return(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
