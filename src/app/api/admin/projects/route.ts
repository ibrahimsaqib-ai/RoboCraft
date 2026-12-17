import { NextRequest, NextResponse } from "next/server";
import { ProjectStatus } from "@prisma/client";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { hasUnknownComponents, parseAdminProject } from "@/lib/project-submission";

/**
 * The admin publishes a project straight to the live catalog (curated or
 * native). Admin-authored projects skip the review queue: they are APPROVED
 * on creation.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdmin(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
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

  const baseSlug = slugify(fields.title, 60, "project");
  const existing = await prisma.project.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = existing ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}` : baseSlug;

  const created = await prisma.project.create({
    data: {
      ...fields,
      pinoutTable: fields.pinoutTable ?? [],
      slug,
      status: ProjectStatus.APPROVED,
      authorId: user.id,
      components: bom.length > 0 ? { create: bom } : undefined,
    },
    select: { id: true, slug: true, status: true },
  });

  return NextResponse.json({ project: created }, { status: 201 });
}
