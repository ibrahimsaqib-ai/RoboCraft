import { Suspense } from "react";
import Link from "next/link";
import { Clock, ExternalLink, FolderKanban, PencilLine, Plus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { SignInGate } from "@/components/SignInGate";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Waiting for review", className: "bg-sky-50 text-sky-700 border-sky-200" },
  APPROVED: { label: "Live", className: "bg-brand-50 text-brand-700 border-brand-200" },
  REJECTED: { label: "Needs changes", className: "bg-amber-50 text-amber-800 border-amber-200" },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export default function MyProjectsPage() {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My projects</h1>
            <p className="mt-1 text-sm text-slate-600">
              Everything you&apos;ve submitted, and where each one is in review.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" />
            Publish a project
          </Link>
        </div>
        <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
          <MyProjectsContent />
        </Suspense>
      </main>
    </div>
  );
}

async function MyProjectsContent() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <SignInGate
        icon={<FolderKanban className="h-10 w-10" />}
        title="Sign in to see your projects"
        body="Track your submissions and fix anything a moderator sends back."
        next="/my-projects"
      />
    );
  }

  const projects = await prisma.project.findMany({
    where: { authorId: user.id },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      status: true,
      rejectionReason: true,
      submittedAt: true,
      updatedAt: true,
      _count: { select: { reviews: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  if (projects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <FolderKanban className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No projects yet</h2>
        <p className="mt-1 text-sm text-slate-600">
          Share a build and a moderator will check it before it goes live.
        </p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {projects.map((project) => {
        const status = STATUS[project.status];
        return (
          <li key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.className}`}>
                    {status.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Sent {dateFormat.format(project.submittedAt)}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900">{project.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{project.summary}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {project.status === "APPROVED" ? (
                  <Link
                    href={`/projects/${project.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View live
                  </Link>
                ) : (
                  <Link
                    href={`/my-projects/${project.id}/edit`}
                    className={
                      project.status === "REJECTED"
                        ? "inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                        : "inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    }
                  >
                    <PencilLine className="h-4 w-4" />
                    {project.status === "REJECTED" ? "Fix and resubmit" : "Edit"}
                  </Link>
                )}
              </div>
            </div>
            {project.status === "REJECTED" && project.rejectionReason && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">Moderator note</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-amber-900">{project.rejectionReason}</p>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
