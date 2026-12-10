import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import type { MatchedProjectResult } from "@/lib/matching";

const DIFFICULTY_LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

const BUILD_TIME_LABELS: Record<string, string> = {
  WEEKEND: "Weekend",
  WEEKS: "1–2 Weeks",
  SEMESTER: "Semester",
};

const DOMAIN_LABELS: Record<string, string> = {
  ROBOTICS: "Robotics",
  IOT: "IoT",
  HOME_AUTOMATION: "Home Automation",
  COMPUTER_VISION: "Computer Vision",
  SENSOR_SYSTEMS: "Sensor Systems",
  WEARABLES: "Wearables",
};

export function ProjectCard({ project }: { project: MatchedProjectResult }) {
  const isReady = project.matchTier === "READY";
  const isAlmost = project.matchTier === "ALMOST_THERE";

  const missingPreview = project.missingComponents
    .slice(0, 2)
    .map((m) => (m.quantity > 1 ? `${m.componentName} (×${m.quantity})` : m.componentName))
    .join(", ");
  const extraMissing = project.missingComponents.length - 2;

  const browsePreview = [
    ...project.matchedComponents,
    ...project.missingComponents,
  ]
    .slice(0, 3)
    .map((b) => b.componentName)
    .join(", ");
  const totalShownInBrowse =
    project.matchedComponents.length + project.missingComponents.length;

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      {/* Tier accent along the top edge: green when buildable, amber when close. */}
      {(isReady || isAlmost) && (
        <span
          aria-hidden
          className={`absolute inset-x-0 top-0 h-0.5 bg-linear-to-r ${
            isReady ? "from-emerald-500 to-emerald-300" : "from-amber-400 to-orange-400"
          }`}
        />
      )}
      <div>
        {/* Top Row: Match Status + Source */}
        <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
          {isReady ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {project.hasSubstituteMatch
                ? "Ready (compatible substitute)"
                : "Ready to build"}
            </span>
          ) : isAlmost ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {project.matchedCount}/{project.totalRequired} parts owned
            </span>
          ) : (
            <span className="text-slate-500">
              {project.totalRequired} required part{project.totalRequired === 1 ? "" : "s"}
            </span>
          )}

          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            {project.buildVerificationsCount > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {project.buildVerificationsCount}
              </span>
            )}
            <span className="truncate font-medium text-slate-500">
              {project.sourceType === "COMMUNITY"
                ? "Community"
                : project.sourceSite ?? "Curated"}
            </span>
          </div>
        </div>

        {/* Title & Summary */}
        <Link href={`/projects/${project.slug}`} className="block">
          <h3 className="text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
            {project.title}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {project.summary}
        </p>

        {/* Clean Metadata Line */}
        <p className="mt-3 text-xs font-medium text-slate-400">
          {DIFFICULTY_LABELS[project.difficulty] ?? project.difficulty}
          {" · "}
          {BUILD_TIME_LABELS[project.buildTime] ?? project.buildTime}
          {" · "}
          {DOMAIN_LABELS[project.domain] ?? project.domain}
        </p>
      </div>

      {/* Bottom: Compact BOM Summary + Action */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        {isAlmost && (
          <div className="mb-2.5">
            <div className="mb-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${Math.min(100, project.matchPercentage)}%` }}
              />
            </div>
            <p className="truncate text-xs text-slate-600">
              <span className="font-medium text-rose-600">Missing:</span>{" "}
              {missingPreview}
              {extraMissing > 0 ? ` +${extraMissing} more` : ""}
            </p>
          </div>
        )}

        {isReady && project.hasSubstituteMatch && (
          <p className="mb-2.5 truncate text-xs text-sky-700">
            Substitute:{" "}
            {project.substituteMatches
              .map((s) => `${s.ownedSubstitute.name} → ${s.required.componentName}`)
              .join(", ")}
          </p>
        )}

        {project.matchTier === "BROWSE" && browsePreview && (
          <p className="mb-2.5 truncate text-xs text-slate-500">
            {browsePreview}
            {totalShownInBrowse > 3 ? ` +${totalShownInBrowse - 3} more` : ""}
          </p>
        )}

        <div className="flex items-center justify-between text-xs">
          <Link
            href={`/projects/${project.slug}`}
            className="font-semibold text-slate-900 transition-colors hover:text-brand-700"
          >
            View guide & BOM →
          </Link>

          {project.sourceType === "CURATED" && project.externalUrl && (
            <a
              href={project.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-slate-400 transition-colors hover:text-slate-700"
            >
              Source
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
