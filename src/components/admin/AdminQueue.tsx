import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ModerationQueue } from "@/components/ModerationQueue";
import { Pagination, PAGE_SIZE, parsePageParam } from "@/components/Pagination";
import { prisma } from "@/lib/prisma";

const STATUS_TABS = [
  { id: "pending", label: "Waiting for review", status: "PENDING" as const },
  { id: "rejected", label: "Sent back", status: "REJECTED" as const },
  { id: "approved", label: "Approved", status: "APPROVED" as const },
];

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

/**
 * The review queue: community submissions by status plus pending component
 * requests. Shared by the admin dashboard (?tab=queue) and /admin/moderation.
 * `basePath` is the path only; `baseQuery` holds params to keep on every link
 * (e.g. { tab: "queue" } on the dashboard).
 */
export async function AdminQueue({
  basePath,
  baseQuery = {},
  status: statusParam,
  page: pageParam,
}: {
  basePath: string;
  baseQuery?: Record<string, string>;
  status?: string;
  page?: string;
}) {
  const tab = STATUS_TABS.find((t) => t.id === statusParam) ?? STATUS_TABS[0];
  const page = parsePageParam(pageParam);

  // Query params carried by the sub-tab links and by Pagination.
  const paramsFor = (statusId: string): Record<string, string | undefined> => ({
    ...baseQuery,
    status: statusId === "pending" ? undefined : statusId,
  });
  const hrefFor = (statusId: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(paramsFor(statusId))) if (v) qs.set(k, v);
    const query = qs.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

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
    <div className="flex flex-col gap-8">
      <section>
        <nav className="flex flex-wrap gap-2" aria-label="Submission status">
          {STATUS_TABS.map((t) => (
            <Link
              key={t.id}
              href={hrefFor(t.id)}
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
          basePath={basePath}
          params={paramsFor(tab.id)}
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
    <span className={`rounded-md px-2 py-0.5 ${ok ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-800"}`}>
      {ok ? "✓" : "✗"} {label}
    </span>
  );
}
