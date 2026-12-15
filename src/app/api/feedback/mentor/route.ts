import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const QUESTION_MAX_LENGTH = 2_000;
const ANSWER_MAX_LENGTH = 12_000;
const NOTE_MAX_LENGTH = 1_000;

/**
 * POST /api/feedback/mentor — a student rates one mentor reply. Mentor replies
 * aren't persisted, so the question and answer are snapshotted here. Stored in
 * PostgreSQL to measure real-world AI accuracy.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to leave feedback." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const helpful = body?.helpful;
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  if (typeof helpful !== "boolean" || !question || !answer) {
    return NextResponse.json({ error: "Missing rating, question or answer." }, { status: 400 });
  }

  const slug = typeof body?.slug === "string" && body.slug ? body.slug : null;
  const blueprintId =
    typeof body?.blueprintId === "string" && body.blueprintId ? body.blueprintId : null;
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, NOTE_MAX_LENGTH) : null;

  await prisma.mentorFeedback.create({
    data: {
      userId: user.id,
      projectSlug: slug,
      blueprintId,
      question: question.slice(0, QUESTION_MAX_LENGTH),
      answer: answer.slice(0, ANSWER_MAX_LENGTH),
      helpful,
      note: note || null,
    },
  });

  return NextResponse.json({ ok: true });
}
