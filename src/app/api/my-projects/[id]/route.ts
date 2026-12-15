import { NextRequest, NextResponse } from "next/server";
import { ProjectStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasUnknownComponents, parseProjectSubmission } from "@/lib/project-submission";

/**
 * The author saves changes to a project that is waiting for review or was
 * sent back, and it goes (back) into the review queue. Approved projects
 * are live and can't be edited here.
 */
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to edit your project." }, { status: 401 });
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { authorId: true, status: true, slug: true },
  });
  if (!project || project.authorId !== user.id) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.status === ProjectStatus.APPROVED) {
    return NextResponse.json(
      { error: "This project is already live, so it can't be edited here." },
      { status: 409 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = parseProjectSubmission(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { fields, bom } = parsed.submission;
  if (await hasUnknownComponents(bom)) {
    return NextResponse.json(
      { error: "The BOM lists a component that isn't in the catalog." },
      { status: 400 }
    );
  }

  // Only while it's still not approved: a moderator may approve between the
  // check above and this write.
  const saved = await prisma.$transaction(async (tx) => {
    const changed = await tx.project.updateMany({
      where: { id, authorId: user.id, status: { not: ProjectStatus.APPROVED } },
      data: {
        ...fields,
        pinoutTable: fields.pinoutTable ?? [],
        status: ProjectStatus.PENDING,
        rejectionReason: null,
        submittedAt: new Date(),
      },
    });
    if (changed.count === 0) return false;
    await tx.projectComponent.deleteMany({ where: { projectId: id } });
    await tx.projectComponent.createMany({
      data: bom.map((item) => ({ ...item, projectId: id })),
    });
    return true;
  });

  if (!saved) {
    return NextResponse.json(
      { error: "This project was approved while you were editing. Refresh to see it." },
      { status: 409 }
    );
  }
  return NextResponse.json({ project: { id, slug: project.slug, status: ProjectStatus.PENDING } });
}

/**
 * The author deletes one of their own submissions. Only while it isn't
 * approved: a live project stays, so published builds can't vanish. The BOM,
 * reviews, verifications and bookmarks cascade with it.
 */
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to delete your project." }, { status: 401 });
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({
    where: { id },
    select: { authorId: true, status: true },
  });
  if (!project || project.authorId !== user.id) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.status === ProjectStatus.APPROVED) {
    return NextResponse.json(
      { error: "This project is live, so it can't be deleted here." },
      { status: 409 }
    );
  }

  const deleted = await prisma.project.deleteMany({
    where: { id, authorId: user.id, status: { not: ProjectStatus.APPROVED } },
  });
  if (deleted.count === 0) {
    return NextResponse.json(
      { error: "This project was approved before it could be deleted. Refresh to see it." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true });
}
