import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import type { MatchedProjectResult } from "@/lib/matching";

const DIFFICULTY_STYLES: Record<string, string> = {
  BEGINNER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  INTERMEDIATE: "bg-sky-50 text-sky-700 border-sky-200",
  ADVANCED: "bg-purple-50 text-purple-700 border-purple-200",
};

const BUILD_TIME_LABELS: Record<string, string> = {
  WEEKEND: "Weekend (1–2 days)",
  WEEKS: "1–2 Weeks",
  SEMESTER: "Semester / Capstone",
};

const DOMAIN_LABELS: Record<string, string> = {
  ROBOTICS: "Robotics",
  IOT: "IoT & Sensors",
  HOME_AUTOMATION: "Home Automation",
  COMPUTER_VISION: "Computer Vision",
  SENSOR_SYSTEMS: "Sensor Systems",
  WEARABLES: "Wearables",
};

export function ProjectCard({ project }: { project: MatchedProjectResult }) {
  const isReady = project.matchTier === "READY";
  const isAlmost = project.matchTier === "ALMOST_THERE";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md">
      <div>
        {/* Top Row: Match Tier + Source */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {isReady && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                project.hasSubstituteMatch
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {project.hasSubstituteMatch ? (
                <>
                  <Repeat className="h-3.5 w-3.5" />
                  100% Match (via compatible substitute)
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  100% Match — Ready to Build
                </>
              )}
            </span>
          )}

          {isAlmost && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              {project.matchedCount} of {project.totalRequired} parts owned — Missing{" "}
              {project.missingCount}
            </span>
          )}

          {project.matchTier === "BROWSE" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <Layers className="h-3.5 w-3.5" />
              {project.totalRequired} required parts
            </span>
          )}

          <div className="flex items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                project.sourceType === "COMMUNITY"
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {project.sourceType === "COMMUNITY"
                ? "Community Original"
                : project.sourceSite ?? "Curated Guide"}
            </span>
            {project.buildVerificationsCount > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                title="Verified student builds"
              >
                <ShieldCheck className="h-3 w-3" />
                {project.buildVerificationsCount}
              </span>
            )}
          </div>
        </div>

        {/* Title & Summary */}
        <Link href={`/projects/${project.slug}`} className="group block">
          <h3 className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-emerald-700">
            {project.title}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {project.summary}
        </p>

        {/* Metadata Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded-md border px-2 py-0.5 font-medium ${
              DIFFICULTY_STYLES[project.difficulty] ?? "bg-slate-50 text-slate-700"
            }`}
          >
            {project.difficulty.charAt(0) + project.difficulty.slice(1).toLowerCase()}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
            <Clock className="h-3 w-3" />
            {BUILD_TIME_LABELS[project.buildTime] ?? project.buildTime}
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
            {DOMAIN_LABELS[project.domain] ?? project.domain}
          </span>
        </div>

        {/* BOM Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.matchedComponents.map((item) => (
            <span
              key={item.componentId}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
            >
              ✓ {item.componentName}
              {item.quantity > 1 && (
                <span className="font-mono text-[10px] font-bold">×{item.quantity}</span>
              )}
            </span>
          ))}

          {project.substituteMatches.map((sub) => (
            <span
              key={sub.required.componentId}
              className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800"
              title={`Your ${sub.ownedSubstitute.name} can substitute for ${sub.required.componentName}`}
            >
              ⇄ {sub.required.componentName} (via {sub.ownedSubstitute.name})
            </span>
          ))}

          {project.missingComponents.map((item) => (
            <span
              key={item.componentId}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                project.matchTier === "BROWSE"
                  ? "border-slate-200 bg-slate-50 text-slate-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {project.matchTier === "BROWSE" ? "•" : "Missing:"} {item.componentName}
              {item.quantity > 1 && (
                <span className="font-mono text-[10px] font-bold">×{item.quantity}</span>
              )}
            </span>
          ))}
        </div>

        {project.hasMultiQuantityRequired && project.matchTier !== "BROWSE" && (
          <p className="mt-2.5 text-[11px] text-slate-500">
            * Requires multiple units of at least one part (e.g. ×2 or ×4) — verify your stock.
          </p>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <Link
          href={`/projects/${project.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          View Project & BOM
          <ArrowRight className="h-4 w-4" />
        </Link>

        {project.sourceType === "CURATED" && project.externalUrl && (
          <a
            href={project.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            Original Guide
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </article>
  );
}
