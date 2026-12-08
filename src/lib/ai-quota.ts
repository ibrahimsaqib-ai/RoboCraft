// Per-user hourly limits on AI calls, counted in the AiRequest table so they
// hold across server instances.

import { AiRequestKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const AI_HOURLY_LIMITS: Record<AiRequestKind, number> = {
  MENTOR: 40,
  GENERATE: 6,
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * Records one AI call if the user is under their hourly limit. Returns how
 * many minutes until a slot frees up when they are not.
 */
export async function takeAiQuota(
  userId: string,
  kind: AiRequestKind
): Promise<{ ok: true } | { ok: false; retryAfterMinutes: number }> {
  const since = new Date(Date.now() - HOUR_MS);
  const recent = await prisma.aiRequest.findMany({
    where: { userId, kind, createdAt: { gte: since } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  const limit = AI_HOURLY_LIMITS[kind];
  if (recent.length >= limit) {
    const oldest = recent[recent.length - limit].createdAt.getTime();
    const retryAfterMinutes = Math.max(1, Math.ceil((oldest + HOUR_MS - Date.now()) / 60_000));
    return { ok: false, retryAfterMinutes };
  }

  await prisma.aiRequest.create({ data: { userId, kind } });
  return { ok: true };
}
