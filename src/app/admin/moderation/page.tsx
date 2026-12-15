import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { ModerationQueue } from "@/components/ModerationQueue";
import { Pagination, PAGE_SIZE, parsePageParam } from "@/components/Pagination";
import { getCurrentUser, isModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TABS = [
  { id: "pending", label: "Waiting for review", status: "PENDING" },
  { id: "rejected", label: "Sent back", status: "REJECTED" },
  { id: "approved", label: "Approved", status: "APPROVED" },
] as const;

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <h1 className="text-2xl font-bold tracking-tight text-ink">Review queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Open a submission to check its schematic, code and parts, then approve it or send it back
          with a note. The student is emailed either way.
        </p>
        <Suspense
          fallback={<div className="mt-6 h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />}
        >
          <ModerationContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function ModerationContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const user = await getCurrentUser();

  if (!isModerator(user)) {
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Moderator access required</h2>
        <p className="mt-1 text-sm text-slate-600">
          Sign in with an account holding the ADMIN or MODERATOR role to review submissions.
        </p>
        <Link
          href="/login?next=/admin/moderation"
          className="mt-5 inline-flex rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const { tab: tabParam, page: pageParam } = await searchParams;
  const tab = TABS.find((t) => t.id === tabParam) ?? TABS[0];
  const page = parsePageParam(pageParam);

  const [counts, projects, pendingRequests] = await Promise.all([
    prisma.project.groupBy({
      by: ["status"],
      where: { sourceType: "COMMUNITY" },
      _count: { _all: true },
    }),
    prisma.project.findMany({
      where: { status: tab.status, sourceType: "COMMUNITY" },
      select: {
        id: true,
        title: true,
        summary: true,
        submittedAt: true,
        updatedAt: true,
        schematicUrl: true,
        codeSnippet: true,
        githubUrl: true,
        pinoutTable: true,
        rejectionReason: true,
        author: { select: { username: true, name: true, email: true } },
        _count: { select: { components: true, reviews: true } },
      },
      // Oldest first while waiting, so nobody waits longest; newest first otherwise.
      orderBy: tab.status === "PENDING" ? { submittedAt: "asc" } : { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.componentRequest.findMany({
      where: { status: "PENDING" },
      include: { user: { select: { username: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const countFor = (status: string) => counts.find((c) => c.status === status)?._count._all ?? 0;

  return (
    <div className="mt-6 flex flex-col gap-8">
      <section>
        <nav className="flex flex-wrap gap-2" aria-label="Submission status">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={t.id === "pending" ? "/admin/moderation" : `/admin/moderation?tab=${t.id}`}
              aria-current={t.id === tab.id ? "page" : undefined}
              className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                t.id === tab.id
                  ? "border-ink bg-ink text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.label} <span className="opacity-70">({countFor(t.status)})</span>
            </Link>
          ))}
        </nav>

        {projects.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Nothing here right now.
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {projects.map((p) => {
              const pinoutRows = Array.isArray(p.pinoutTable) ? p.pinoutTable.length : 0;
              return (
                <li key={p.id}>
                  <Link
                    href={`/admin/projects/${p.id}`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-ink">{p.title}</h3>
                        {tab.status === "PENDING" && p._count.reviews > 0 && (
                          <span className="rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                            Resubmitted
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {p.author
                          ? `${p.author.name ?? p.author.username} · ${p.author.email}`
                          : "Deleted account"}{" "}
                        · {dateFormat.format(tab.status === "PENDING" ? p.submittedAt : p.updatedAt)}
                      </p>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{p.summary}</p>
                      {tab.status === "REJECTED" && p.rejectionReason && (
                        <p className="mt-2 line-clamp-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                          Note: {p.rejectionReason}
                        </p>
                      )}
                      <p className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-medium">
                        <Flag ok={Boolean(p.schematicUrl)} label="Schematic" />
                        <Flag ok={Boolean(p.codeSnippet || p.githubUrl)} label="Code" />
                        <Flag ok={pinoutRows > 0} label={`Pinout ${pinoutRows}`} />
                        <Flag ok={p._count.components > 0} label={`BOM ${p._count.components}`} />
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          page={page}
          totalCount={countFor(tab.status)}
          basePath="/admin/moderation"
          params={{ tab: tab.id === "pending" ? undefined : tab.id }}
        />
      </section>

      <ModerationQueue
        initialRequests={pendingRequests.map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          notes: r.notes,
          requesterUsername: r.user.username,
        }))}
      />
    </div>
  );
}

function Flag({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 ${
        ok ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-800"
      }`}
    >
      {ok ? "✓" : "✗"} {label}
    </span>
  );
}
