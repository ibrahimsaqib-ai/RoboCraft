import { NextRequest, NextResponse } from "next/server";
import { ProjectStatus, RequestStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { approvedEmail, rejectedEmail } from "@/lib/review-emails";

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
    const note =
      typeof body.rejectionReason === "string" ? body.rejectionReason.trim().slice(0, 2000) : "";
    if (decision === "REJECTED" && note.length < 10) {
      return NextResponse.json(
        { error: "Write a short note (10+ characters) so the student knows what to fix." },
        { status: 400 }
      );
    }
    return reviewProject(request, user.id, id, decision, note);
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
      const baseSlug = slugify(reqRecord.name, 50, "component");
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

type EmailOutcome = "sent" | "failed" | "not_configured" | "no_author";

/**
 * Records one decision on a pending project and emails the author. The
 * status only changes while the project is still PENDING, so two moderators
 * clicking at once can't both decide (or both send an email).
 */
async function reviewProject(
  request: NextRequest,
  reviewerId: string,
  id: string,
  decision: "APPROVED" | "REJECTED",
  note: string
) {
  const project = await prisma.project.findUnique({
    where: { id },
    select: {
      slug: true,
      title: true,
      status: true,
      author: { select: { email: true, name: true, username: true } },
    },
  });
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const review = await prisma.$transaction(async (tx) => {
    const changed = await tx.project.updateMany({
      where: { id, status: ProjectStatus.PENDING },
      data: {
        status: decision === "APPROVED" ? ProjectStatus.APPROVED : ProjectStatus.REJECTED,
        rejectionReason: decision === "REJECTED" ? note : null,
      },
    });
    if (changed.count === 0) return null;
    return tx.projectReview.create({
      data: { projectId: id, reviewerId, decision, note: note || null },
      select: { id: true },
    });
  });

  if (!review) {
    return NextResponse.json(
      { error: "This project was already reviewed. Refresh to see its current status." },
      { status: 409 }
    );
  }

  let email: EmailOutcome = "no_author";
  if (project.author) {
    if (!isEmailConfigured()) {
      email = "not_configured";
    } else {
      const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
      const to = {
        email: project.author.email,
        name: project.author.name || project.author.username,
      };
      const message =
        decision === "APPROVED"
          ? approvedEmail({ to, projectTitle: project.title, link: `${origin}/projects/${project.slug}` })
          : rejectedEmail({
              to,
              projectTitle: project.title,
              link: `${origin}/my-projects/${id}/edit`,
              reason: note,
            });
      const sent = await sendEmail(message);
      email = sent.ok ? "sent" : "failed";
      if (sent.ok) {
        await prisma.projectReview.update({ where: { id: review.id }, data: { emailSent: true } });
      }
    }
  }

  return NextResponse.json({ status: decision, email });
}
