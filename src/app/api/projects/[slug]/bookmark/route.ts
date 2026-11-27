import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to bookmark projects." },
      { status: 401 }
    );
  }

  const { slug } = await context.params;
  const project = await prisma.project.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!project || project.status !== "APPROVED") {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const existing = await prisma.bookmark.findUnique({
    where: {
      userId_projectId: { userId: user.id, projectId: project.id },
    },
  });

  if (existing) {
    await prisma.bookmark.delete({ where: { id: existing.id } });
    return NextResponse.json({ bookmarked: false });
  }

  await prisma.bookmark.create({
    data: { userId: user.id, projectId: project.id },
  });
  return NextResponse.json({ bookmarked: true });
}
