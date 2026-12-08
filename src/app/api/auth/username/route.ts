import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateUsername } from "@/lib/username";

/** GET /api/auth/username?u=handle → { available, reason? } */
export async function GET(request: NextRequest) {
  const username = (request.nextUrl.searchParams.get("u") ?? "").trim().toLowerCase();

  const problem = validateUsername(username);
  if (problem) {
    return NextResponse.json({ available: false, reason: problem });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ available: true });
  }

  const existing = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });

  return NextResponse.json(
    existing
      ? { available: false, reason: "That username is already taken." }
      : { available: true }
  );
}
