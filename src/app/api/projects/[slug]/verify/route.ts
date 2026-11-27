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
      { error: "Sign in to verify that you built this project." },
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

  const existing = await prisma.buildVerification.findUnique({
    where: {
      userId_projectId: { userId: user.id, projectId: project.id },
    },
  });

  let verified = false;
  if (existing) {
    await prisma.buildVerification.delete({ where: { id: existing.id } });
  } else {
    await prisma.buildVerification.create({
      data: { userId: user.id, projectId: project.id },
    });
    verified = true;
  }

  const count = await prisma.buildVerification.count({
    where: { projectId: project.id },
  });

  return NextResponse.json({ verified, count });
}
