import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * The admin blocks or unblocks a user account. A blocked account is treated as
 * signed out everywhere (see getCurrentUser). Admins cannot block themselves or
 * another admin, so the platform can never lock out all of its admins.
 */
export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { blocked?: unknown } | null;
  if (!body || typeof body.blocked !== "boolean") {
    return NextResponse.json({ error: "Pass { blocked: true | false }." }, { status: 400 });
  }

  if (id === user.id) {
    return NextResponse.json({ error: "You can't block your own account." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
  if (target.role === "ADMIN") {
    return NextResponse.json({ error: "Admin accounts can't be blocked." }, { status: 400 });
  }

  await prisma.user.update({ where: { id }, data: { blocked: body.blocked } });
  return NextResponse.json({ ok: true, blocked: body.blocked });
}
