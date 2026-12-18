import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { refundAiQuota, takeAiQuota } from "@/lib/ai-quota";
import { MAX_GENERATOR_PARTS, parseFilters } from "@/lib/blueprint";
import { BlueprintError, findCachedBlueprint, generateBlueprint } from "@/lib/blueprint-service";
import { isNvidiaConfigured, NvidiaError } from "@/lib/nvidia";
import { prisma } from "@/lib/prisma";

export const maxDuration = 240;

/**
 * Designs a custom project from the signed-in user's selected catalog parts.
 * Returns { id } of the stored blueprint; identical requests reuse it.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to generate a custom project." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const rawIds = Array.isArray(body?.componentIds) ? body.componentIds : [];
  const ids = [...new Set(rawIds.filter((id): id is string => typeof id === "string" && id.length > 0))];
  if (ids.length === 0) {
    return NextResponse.json({ error: "Select at least one part first." }, { status: 400 });
  }
  if (ids.length > MAX_GENERATOR_PARTS) {
    return NextResponse.json(
      { error: `Select at most ${MAX_GENERATOR_PARTS} parts for a custom project.` },
      { status: 400 }
    );
  }

  // Only canonical catalog parts reach the prompt: names come from the DB.
  const parts = await prisma.component.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, category: true },
    orderBy: { name: "asc" },
  });
  if (parts.length !== ids.length) {
    return NextResponse.json({ error: "Some selected parts aren't in the catalog." }, { status: 400 });
  }

  const filters = parseFilters(body ?? {});
  const cached = await findCachedBlueprint(ids, filters);
  if (cached) return NextResponse.json({ id: cached.id, cached: true });

  if (!isNvidiaConfigured()) {
    return NextResponse.json(
      { error: "The AI project generator isn't connected yet. Check back soon." },
      { status: 503 }
    );
  }

  const quota = await takeAiQuota(user.id, "GENERATE");
  if (!quota.ok) {
    return NextResponse.json(
      {
        error: `You've reached the hourly limit for custom projects. Try again in ${quota.retryAfterMinutes} min.`,
      },
      { status: 429, headers: { "Retry-After": String(quota.retryAfterMinutes * 60) } }
    );
  }

  try {
    const { id } = await generateBlueprint({ parts, filters, userId: user.id, signal: request.signal });
    return NextResponse.json({ id, cached: false }, { status: 201 });
  } catch (err) {
    // Generation never produced a blueprint, so give the reserved slot back.
    await refundAiQuota(quota.requestId);
    console.error("Blueprint generation failed:", err);
    const message =
      err instanceof NvidiaError || err instanceof BlueprintError
        ? err.message
        : "The AI couldn't design a project right now. Try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
