import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { takeAiQuota } from "@/lib/ai-quota";
import { getBlueprintById } from "@/lib/blueprint-service";
import { getProjectBySlug } from "@/lib/catalog-service";
import { buildMentorSystemPrompt, parseMentorMessages, type MentorProject } from "@/lib/mentor";
import { getMentorBackend } from "@/lib/mentor-backend";
import { NvidiaError } from "@/lib/nvidia";

export const maxDuration = 120;

/**
 * Streams the Project Mentor's reply as plain text. The project (or AI
 * blueprint) context is loaded here from its id, never taken from the client.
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
  const blueprintId = typeof body?.blueprintId === "string" ? body.blueprintId : "";
  if (!slug && !blueprintId) {
    return NextResponse.json({ error: "Missing project." }, { status: 400 });
  }

  const parsed = parseMentorMessages(body?.messages);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const project = await loadMentorProject(slug, blueprintId);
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

  const quota = await takeAiQuota(user.id, "MENTOR");
  if (!quota.ok) {
    return NextResponse.json(
      {
        error: `You've reached the hourly limit for mentor messages. Try again in ${quota.retryAfterMinutes} min.`,
      },
      { status: 429, headers: { "Retry-After": String(quota.retryAfterMinutes * 60) } }
    );
  }

  const chunks = backend.streamReply({
    system: buildMentorSystemPrompt(project),
    messages: parsed.messages,
    signal: request.signal,
  });

  // Wait for the first piece so an API failure becomes a proper error
  // response instead of a stream that breaks mid-way.
  let first: IteratorResult<string>;
  try {
    first = await chunks.next();
  } catch (err) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.error("Mentor reply failed:", err);
    const message =
      err instanceof NvidiaError ? err.message : "The mentor couldn't answer. Try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const encoder = new TextEncoder();
  let pending: IteratorResult<string> | null = first;

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = pending ?? (await chunks.next());
        pending = null;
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

async function loadMentorProject(slug: string, blueprintId: string): Promise<MentorProject | null> {
  if (blueprintId) {
    const found = await getBlueprintById(blueprintId);
    return found?.mentorProject ?? null;
  }
  const { project } = await getProjectBySlug(slug);
  return project;
}
