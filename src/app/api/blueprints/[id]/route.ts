import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * A user deletes an AI blueprint they generated. Only the creator can, and
 * their feedback rows cascade with it. The cache key goes too, so an
 * identical request later just generates a fresh one.
 */
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to delete your blueprint." }, { status: 401 });
  }

  const { id } = await context.params;
  const blueprint = await prisma.generatedBlueprint.findUnique({
    where: { id },
    select: { createdById: true },
  });
  if (!blueprint || blueprint.createdById !== user.id) {
    return NextResponse.json({ error: "Blueprint not found." }, { status: 404 });
  }

  const deleted = await prisma.generatedBlueprint.deleteMany({
    where: { id, createdById: user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Blueprint not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
