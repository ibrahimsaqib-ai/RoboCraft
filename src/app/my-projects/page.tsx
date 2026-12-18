import { Suspense } from "react";
import Link from "next/link";
import { Clock, ExternalLink, FolderKanban, PencilLine, Plus, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { DeleteButton } from "@/components/DeleteButton";
import { Pagination, PAGE_SIZE, parsePageParam } from "@/components/Pagination";
import { SignInGate } from "@/components/SignInGate";
import { getCurrentUser } from "@/lib/auth";
import { listUserBlueprints } from "@/lib/blueprint-service";
import { prisma } from "@/lib/prisma";

const STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Waiting for review", className: "bg-sky-50 text-sky-700 border-sky-200" },
  APPROVED: { label: "Live", className: "bg-brand-50 text-brand-700 border-brand-200" },
  REJECTED: { label: "Needs changes", className: "bg-amber-50 text-amber-800 border-amber-200" },
};

const LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  WEEKEND: "Weekend",
  WEEKS: "1-2 Weeks",
  SEMESTER: "Semester",
  ROBOTICS: "Robotics",
  IOT: "IoT",
  HOME_AUTOMATION: "Home Automation",
  COMPUTER_VISION: "Computer Vision",
  SENSOR_SYSTEMS: "Sensor Systems",
  WEARABLES: "Wearables",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

const TABS = [
  { id: "projects", label: "Submitted projects" },
  { id: "blueprints", label: "AI blueprints" },
] as const;

export default function MyProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My projects</h1>
            <p className="mt-1 text-sm text-slate-600">
              Everything you&apos;ve submitted and generated, all in one place.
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
          <MyProjectsContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function MyProjectsContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <SignInGate
        icon={<FolderKanban className="h-10 w-10" />}
        title="Sign in to see your projects"
        body="Track your submissions, revisit AI blueprints, and fix anything a moderator sends back."
        next="/my-projects"
      />
    );
  }

  const { tab: tabParam, page: pageParam } = await searchParams;
  const tab = TABS.find((t) => t.id === tabParam) ?? TABS[0];
  const page = parsePageParam(pageParam);
  const skip = (page - 1) * PAGE_SIZE;

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap gap-2" aria-label="My projects sections">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "projects" ? "/my-projects" : `/my-projects?tab=${t.id}`}
            aria-current={t.id === tab.id ? "page" : undefined}
            className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
              t.id === tab.id
                ? "border-ink bg-ink text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab.id === "projects" ? (
        <ProjectsList userId={user.id} page={page} skip={skip} />
      ) : (
        <BlueprintsList userId={user.id} page={page} skip={skip} />
      )}
    </div>
  );
}

async function ProjectsList({
  userId,
  page,
  skip,
}: {
  userId: string;
  page: number;
  skip: number;
}) {
  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where: { authorId: userId },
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
      skip,
      take: PAGE_SIZE,
    }),
    prisma.project.count({ where: { authorId: userId } }),
  ]);

  if (total === 0) {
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
    <>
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
                <div className="flex shrink-0 flex-row flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  {project.status === "APPROVED" ? (
                    <Link
                      href={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-4 w-4" />
                      View live
                    </Link>
                  ) : (
                    <>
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
                      <DeleteButton
                        endpoint={`/api/my-projects/${project.id}`}
                        label="Delete"
                        title="Delete this submission?"
                        body="This permanently removes the project and its parts list. It can't be undone."
                      />
                    </>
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
      <Pagination page={page} totalCount={total} basePath="/my-projects" />
    </>
  );
}

async function BlueprintsList({
  userId,
  page,
  skip,
}: {
  userId: string;
  page: number;
  skip: number;
}) {
  const { items, total } = await listUserBlueprints(userId, { skip, take: PAGE_SIZE });

  if (total === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Sparkles className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No AI blueprints yet</h2>
        <p className="mt-1 text-sm text-slate-600">
          When no catalog project matches your parts, generate a custom blueprint on{" "}
          <Link href="/discover" className="font-semibold text-brand-700 underline">
            Discover
          </Link>{" "}
          and it will show up here.
        </p>
      </div>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((bp) => (
          <li key={bp.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <Link href={`/blueprints/${bp.id}`} className="min-w-0 flex-1 group">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 font-semibold text-violet-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Blueprint
                  </span>
                  {[bp.difficulty, bp.buildTime, bp.domain].map((value) => (
                    <span key={value} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700">
                      {LABELS[value] ?? value}
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {dateFormat.format(bp.createdAt)}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:text-brand-700">{bp.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{bp.summary}</p>
              </Link>
              <div className="flex shrink-0 flex-row flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                <Link
                  href={`/blueprints/${bp.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open
                </Link>
                <DeleteButton
                  endpoint={`/api/blueprints/${bp.id}`}
                  label="Delete"
                  title="Delete this blueprint?"
                  body="This permanently removes the generated blueprint. It can't be undone."
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={page} totalCount={total} basePath="/my-projects" params={{ tab: "blueprints" }} />
    </>
  );
}
