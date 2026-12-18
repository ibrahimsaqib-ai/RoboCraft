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
import type { AdminStats } from "@/lib/admin-stats";
import { TrendChart } from "./TrendChart";

/** The overview tab: lifetime totals as stat cards, then daily trend charts. */
export function AdminOverview({ stats }: { stats: AdminStats }) {
  const { totals } = stats;
  const needsAttention = totals.pendingProjects + totals.pendingRequests;

  return (
    <div className="flex flex-col gap-8">
      {needsAttention > 0 && (
        <Link
          href="/admin?tab=queue"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm transition-colors hover:border-amber-300 sm:flex-row sm:items-center"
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
        <p className="mt-1 text-xs text-slate-500">Tap a highlighted card to see the full list.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <StatCard icon={<Users />} label="Students" value={totals.users} href="/admin?tab=users" />
          <StatCard icon={<FileStack />} label="Projects" value={totals.projects} href="/admin?tab=projects" />
          <StatCard
            icon={<BadgeCheck />}
            label="Live (approved)"
            value={totals.approvedProjects}
            href="/admin?tab=projects"
          />
          <StatCard
            icon={<Clock />}
            label="Pending review"
            value={totals.pendingProjects}
            accent="amber"
            href="/admin?tab=queue"
          />
          <StatCard icon={<Sparkles />} label="AI blueprints" value={totals.blueprints} accent="violet" />
          <StatCard icon={<Cpu />} label="AI requests" value={totals.aiRequests} accent="violet" />
          <StatCard icon={<BadgeCheck />} label="Build verifications" value={totals.verifications} />
          <StatCard icon={<Bookmark />} label="Bookmarks" value={totals.bookmarks} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {totals.curatedProjects} curated · {totals.communityProjects} community ·{" "}
          {totals.blockedUsers} blocked account{totals.blockedUsers === 1 ? "" : "s"}
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          Last {stats.windowDays} days
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {stats.trends.map((series, i) => (
            <TrendChart key={series.label} series={series} hue={CHART_HUES[i % CHART_HUES.length]} />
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
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent?: "brand" | "amber" | "violet";
  href?: string;
}) {
  const accentClass =
    accent === "amber"
      ? "bg-amber-50 text-amber-700"
      : accent === "violet"
        ? "bg-violet-50 text-violet-700"
        : "bg-brand-50 text-brand-700";
  const inner = (
    <>
      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${accentClass} [&_svg]:h-5 [&_svg]:w-5`}>
        {icon}
      </span>
      <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
        {value.toLocaleString("en-US")}
      </p>
      <p className="text-xs font-medium text-slate-500">{label}</p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-brand-300 hover:bg-brand-50/30"
      >
        {inner}
        <span className="mt-1 block text-[11px] font-semibold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">
          View details →
        </span>
      </Link>
    );
  }
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">{inner}</div>;
}

const CHART_HUES = ["#e11d48", "#2563eb", "#7c3aed", "#0891b2"];
const DOMAIN_HUES = ["#2563eb", "#059669", "#d97706", "#7c3aed", "#db2777", "#0891b2", "#ca8a04"];

function DomainBars({ stats }: { stats: AdminStats }) {
  const max = Math.max(1, ...stats.byDomain.map((d) => d.count));
  return (
    <ul className="flex flex-col gap-3">
      {stats.byDomain.map((d, i) => {
        const hue = DOMAIN_HUES[i % DOMAIN_HUES.length];
        return (
          <li key={d.domain} className="flex items-center gap-3 text-sm">
            <span className="flex w-24 shrink-0 items-center gap-2 truncate text-slate-600 sm:w-32">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: hue }} />
              {d.label}
            </span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
              <span
                className="block h-full rounded-full transition-all"
                style={{
                  width: `${(d.count / max) * 100}%`,
                  background: `linear-gradient(90deg, ${hue}cc, ${hue})`,
                }}
              />
            </span>
            <span className="w-8 shrink-0 text-right font-semibold text-ink">{d.count}</span>
          </li>
        );
      })}
    </ul>
  );
}
