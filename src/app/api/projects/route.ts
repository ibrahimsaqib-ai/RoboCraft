import { NextRequest, NextResponse } from "next/server";
import { ProjectStatus, SourceType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { hasUnknownComponents, parseProjectSubmission } from "@/lib/project-submission";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to publish a project." },
      { status: 401 }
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

  const baseSlug = slugify(fields.title, 60, "project");
  const existing = await prisma.project.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = existing
    ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`
    : baseSlug;

  const created = await prisma.project.create({
    data: {
      ...fields,
      slug,
      sourceType: SourceType.COMMUNITY,
      status: ProjectStatus.PENDING,
      authorId: user.id,
      components: { create: bom },
    },
    select: { id: true, slug: true, status: true },
  });

  return NextResponse.json({ project: created }, { status: 201 });
}
