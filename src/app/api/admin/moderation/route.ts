import { NextRequest, NextResponse } from "next/server";
import { ProjectStatus, RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "component"
  );
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN" && user.role !== "MODERATOR") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const type = body.type;
  const id = typeof body.id === "string" ? body.id : "";
  const decision = body.decision;

  if (!id || (decision !== "APPROVED" && decision !== "REJECTED")) {
    return NextResponse.json(
      { error: "Invalid moderation payload." },
      { status: 400 }
    );
  }

  if (type === "project") {
    const rejectionReason =
      typeof body.rejectionReason === "string"
        ? body.rejectionReason.trim()
        : "";
    if (decision === "REJECTED" && rejectionReason.length < 5) {
      return NextResponse.json(
        { error: "Please provide feedback when rejecting a project." },
        { status: 400 }
      );
    }

    const updated = await prisma.project.update({
      where: { id },
      data: {
        status:
          decision === "APPROVED"
            ? ProjectStatus.APPROVED
            : ProjectStatus.REJECTED,
        rejectionReason: decision === "REJECTED" ? rejectionReason : null,
      },
      select: { id: true, status: true },
    });

    return NextResponse.json({ updated });
  }

  if (type === "componentRequest") {
    const reqRecord = await prisma.componentRequest.findUnique({
      where: { id },
    });
    if (!reqRecord) {
      return NextResponse.json(
        { error: "Component request not found." },
        { status: 404 }
      );
    }

    if (decision === "APPROVED") {
      const baseSlug = slugify(reqRecord.name);
      const exists = await prisma.component.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      const slug = exists
        ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`
        : baseSlug;

      await prisma.$transaction([
        prisma.component.create({
          data: {
            name: reqRecord.name,
            slug,
            category: reqRecord.category,
          },
        }),
        prisma.componentRequest.update({
          where: { id },
          data: { status: RequestStatus.APPROVED },
        }),
      ]);
    } else {
      await prisma.componentRequest.update({
        where: { id },
        data: { status: RequestStatus.REJECTED },
      });
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown moderation type." }, { status: 400 });
}
