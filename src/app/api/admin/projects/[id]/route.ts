import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasUnknownComponents, parseAdminProject } from "@/lib/project-submission";

/**
 * The admin edits any project — curated or native, at any status. The current
 * status and slug are left untouched: a live project stays live at the same
 * URL, and the admin isn't bouncing anything back into the review queue.
 */
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id }, select: { id: true, slug: true } });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseAdminProject(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { fields, bom } = parsed.project;

  if (bom.length > 0 && (await hasUnknownComponents(bom))) {
    return NextResponse.json(
      { error: "The BOM lists a component that isn't in the catalog." },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id },
      data: { ...fields, pinoutTable: fields.pinoutTable ?? [] },
    });
    await tx.projectComponent.deleteMany({ where: { projectId: id } });
    if (bom.length > 0) {
      await tx.projectComponent.createMany({
        data: bom.map((item) => ({ ...item, projectId: id })),
      });
    }
  });

  return NextResponse.json({ project: { id, slug: project.slug } });
}

/**
 * The admin deletes any project. The BOM, reviews, verifications and bookmarks
 * cascade with it. This is irreversible — the UI confirms first.
 */
export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  const deleted = await prisma.project.deleteMany({ where: { id } });
  if (deleted.count === 0) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
