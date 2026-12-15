import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const NOTE_MAX_LENGTH = 1_000;

/**
 * POST /api/feedback/blueprint — a student rates whether an AI blueprint was
 * correct. One rating per [blueprint, user]; sending again updates it, so
 * they can change their mind. Stored in PostgreSQL to measure AI accuracy.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to leave feedback." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const blueprintId = typeof body?.blueprintId === "string" ? body.blueprintId : "";
  const helpful = body?.helpful;
  if (!blueprintId || typeof helpful !== "boolean") {
    return NextResponse.json({ error: "Missing blueprint or rating." }, { status: 400 });
  }

  const note = typeof body?.note === "string" ? body.note.trim().slice(0, NOTE_MAX_LENGTH) : null;

  const exists = await prisma.generatedBlueprint.findUnique({
    where: { id: blueprintId },
    select: { id: true },
  });
  if (!exists) {
    return NextResponse.json({ error: "Blueprint not found." }, { status: 404 });
  }

  await prisma.blueprintFeedback.upsert({
    where: { blueprintId_userId: { blueprintId, userId: user.id } },
    create: { blueprintId, userId: user.id, helpful, note: note || null },
    update: { helpful, note: note || null },
  });

  return NextResponse.json({ ok: true, helpful });
}
