import Link from "next/link";
import {
  Bookmark,
  BadgeCheck,
  Clock,
  Cpu,
  FileStack,
  Sparkles,
  Users,
} from "lucide-react";
import type { AdminStats, TrendSeries } from "@/lib/admin-stats";

/** The overview tab: lifetime totals as stat cards, then daily trend charts. */
export function AdminOverview({ stats }: { stats: AdminStats }) {
  const { totals } = stats;
  const needsAttention = totals.pendingProjects + totals.pendingRequests;

  return (
    <div className="flex flex-col gap-8">
      {needsAttention > 0 && (
        <Link
          href="/admin?tab=queue"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm transition-colors hover:border-amber-300"
        >
          <span className="font-semibold text-amber-900">
            {totals.pendingProjects} project{totals.pendingProjects === 1 ? "" : "s"} and{" "}
            {totals.pendingRequests} component request
            {totals.pendingRequests === 1 ? "" : "s"} waiting for review
          </span>
          <span className="shrink-0 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white">
            Open review queue
          </span>
        </Link>
      )}

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Platform totals</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <StatCard icon={<Users />} label="Students" value={totals.users} />
          <StatCard icon={<FileStack />} label="Projects" value={totals.projects} />
          <StatCard icon={<BadgeCheck />} label="Live (approved)" value={totals.approvedProjects} />
          <StatCard icon={<Clock />} label="Pending review" value={totals.pendingProjects} accent="amber" />
          <StatCard icon={<Sparkles />} label="AI blueprints" value={totals.blueprints} accent="violet" />
          <StatCard icon={<Cpu />} label="AI requests" value={totals.aiRequests} accent="violet" />
          <StatCard icon={<BadgeCheck />} label="Build verifications" value={totals.verifications} />
          <StatCard icon={<Bookmark />} label="Bookmarks" value={totals.bookmarks} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {totals.curatedProjects} curated · {totals.communityProjects} community ·{" "}
          {totals.pendingRequests} component request{totals.pendingRequests === 1 ? "" : "s"} pending
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          Last {stats.windowDays} days
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stats.trends.map((series) => (
            <TrendCard key={series.label} series={series} />
          ))}
        </div>
      </section>

      {stats.byDomain.length > 0 && (
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Projects by domain
          </h2>
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <DomainBars stats={stats} />
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent = "brand",
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent?: "brand" | "amber" | "violet";
}) {
  const accentClass =
    accent === "amber"
      ? "bg-amber-50 text-amber-700"
      : accent === "violet"
        ? "bg-violet-50 text-violet-700"
        : "bg-brand-50 text-brand-700";
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${accentClass} [&_svg]:h-5 [&_svg]:w-5`}>
        {icon}
      </span>
      <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
        {value.toLocaleString("en-US")}
      </p>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}

/** A compact SVG bar chart of one metric's daily counts. */
function TrendCard({ series }: { series: TrendSeries }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{series.label}</h3>
        <span className="text-lg font-bold text-ink">{series.total.toLocaleString("en-US")}</span>
      </div>
      <BarChart series={series} />
    </div>
  );
}

function BarChart({ series }: { series: TrendSeries }) {
  const W = 320;
  const H = 72;
  const n = series.points.length;
  const max = Math.max(1, ...series.points.map((p) => p.count));
  const gap = 2;
  const barW = (W - gap * (n - 1)) / n;

  if (series.total === 0) {
    return (
      <div className="mt-3 flex h-[72px] items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-400">
        No activity yet
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mt-3 h-[72px] w-full text-brand-500"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${series.label}: ${series.total} over ${n} days`}
    >
      {series.points.map((p, i) => {
        const h = p.count === 0 ? 1 : Math.max(2, (p.count / max) * (H - 4));
        const x = i * (barW + gap);
        return (
          <rect
            key={p.date}
            x={x}
            y={H - h}
            width={barW}
            height={h}
            rx={1}
            className={p.count === 0 ? "fill-slate-200" : "fill-current"}
          >
            <title>{`${p.date}: ${p.count}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function DomainBars({ stats }: { stats: AdminStats }) {
  const max = Math.max(1, ...stats.byDomain.map((d) => d.count));
  return (
    <ul className="flex flex-col gap-2.5">
      {stats.byDomain.map((d) => (
        <li key={d.domain} className="flex items-center gap-3 text-sm">
          <span className="w-32 shrink-0 truncate text-slate-600">{d.label}</span>
          <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span
              className="block h-full rounded-full bg-brand-500"
              style={{ width: `${(d.count / max) * 100}%` }}
            />
          </span>
          <span className="w-8 shrink-0 text-right font-semibold text-ink">{d.count}</span>
        </li>
      ))}
    </ul>
  );
}
