import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Box,
  Cable,
  Clock,
  Code2,
  ExternalLink,
  PlayCircle,
  User,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { ProjectBomTable } from "@/components/ProjectBomTable";
import { SchematicViewer } from "@/components/SchematicViewer";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { CodeBlock } from "@/components/CodeBlock";
import { PowerSafetyCard } from "@/components/PowerSafetyCard";
import {
  ProjectActions,
  ProjectActionsPlaceholder,
} from "@/components/ProjectActions";
import { getComponentsCatalog, getProjectBySlug } from "@/lib/catalog-service";

interface PinoutRow {
  module: string;
  pin: string;
  targetPin: string;
  notes?: string;
}

const BUILD_TIME_LABELS: Record<string, string> = {
  WEEKEND: "Weekend (1–2 days)",
  WEEKS: "1–2 Weeks",
  SEMESTER: "Semester / Capstone",
};

const DOMAIN_LABELS: Record<string, string> = {
  ROBOTICS: "Robotics",
  IOT: "IoT & Sensor Networks",
  HOME_AUTOMATION: "Home Automation",
  COMPUTER_VISION: "Computer Vision",
  SENSOR_SYSTEMS: "Sensor Systems",
  WEARABLES: "Wearables",
};

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <Suspense
        fallback={
          <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
            <div className="mt-5 h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="mt-6 h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </main>
        }
      >
        <ProjectDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ project }, catalog] = await Promise.all([
    getProjectBySlug(slug),
    getComponentsCatalog(),
  ]);

  if (!project) {
    notFound();
  }

  const allComponentsEquivalentGroups: Record<string, string | null> = {};
  const passiveComponentIds: string[] = [];
  for (const c of catalog.components) {
    allComponentsEquivalentGroups[c.id] = c.equivalentGroup;
    if (c.isCommonPassive) {
      passiveComponentIds.push(c.id);
    }
  }

  const isCurated = project.sourceType === "CURATED";
  const pinouts = Array.isArray(project.pinoutTable)
    ? (project.pinoutTable as unknown as PinoutRow[])
    : [];

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 lg:px-8">
        <BackButton fallbackHref="/discover" className="mb-5" />

        {/* Project Header Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`rounded-md px-2.5 py-1 font-semibold uppercase tracking-wide ${
                    isCurated
                      ? "bg-slate-100 text-slate-700"
                      : "bg-indigo-50 text-indigo-700"
                  }`}
                >
                  {isCurated
                    ? `Curated · ${project.sourceSite ?? "External Guide"}`
                    : "Community Original"}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
                  {project.difficulty.charAt(0) +
                    project.difficulty.slice(1).toLowerCase()}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
                  <Clock className="h-3.5 w-3.5" />
                  {BUILD_TIME_LABELS[project.buildTime] ?? project.buildTime}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
                  {DOMAIN_LABELS[project.domain] ?? project.domain}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {project.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {project.summary}
              </p>

              {project.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <Suspense fallback={<ProjectActionsPlaceholder showVerify={!isCurated} />}>
              <ProjectActions
                slug={project.slug}
                projectTitle={project.title}
                showVerify={!isCurated}
                authorId={project.authorId}
                verificationsCount={project.buildVerificationsCount}
              />
            </Suspense>
          </div>

          {!isCurated && (project.author || project.sourceSite) && (
            <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              {project.author && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>Published by</span>
                  <Link
                    href={`/user/${project.author.username}`}
                    className="font-semibold text-slate-800 hover:text-brand-700"
                  >
                    {project.author.name ?? project.author.username}
                  </Link>
                </div>
              )}
              {project.sourceSite && (
                <div className="flex items-center gap-1.5">
                  <span>Original idea inspired by</span>
                  {project.externalUrl ? (
                    <a
                      href={project.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-brand-700"
                    >
                      {project.sourceSite}
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  ) : (
                    <span className="font-medium text-slate-700">
                      {project.sourceSite}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Bill of Materials (Shared by both Curated & Native) */}
        <section className="mt-6">
          <ProjectBomTable
            bom={project.bom}
            allComponentsEquivalentGroups={allComponentsEquivalentGroups}
            passiveComponentIds={passiveComponentIds}
          />
        </section>

        {/* CURATED EXTERNAL PROJECT VIEW */}
        {isCurated && (
          <section className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/60 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Full Tutorial & Code Hosted on {project.sourceSite ?? "Source Site"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  RoboCraft catalogs verified BOMs so you know you can build this before
                  clicking out. All schematics and source code remain on the original
                  author&apos;s page.
                </p>
              </div>
              {project.externalUrl && (
                <a
                  href={project.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-700"
                >
                  View Full Guide on {project.sourceSite ?? "Source Site"}
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </section>
        )}

        {/* NATIVE COMMUNITY PROJECT VIEW */}
        {!isCurated && (
          <div className="mt-6 flex flex-col gap-6">
            {/* External Repo / Demo / CAD Links */}
            {(project.githubUrl || project.youtubeUrl || project.cadUrl) && (
              <section className="flex flex-wrap gap-3">
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs hover:bg-slate-50"
                  >
                    <Code2 className="h-4 w-4" />
                    Source Code (GitHub)
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </a>
                )}
                {project.youtubeUrl && (
                  <a
                    href={project.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs hover:bg-slate-50"
                  >
                    <PlayCircle className="h-4 w-4 text-rose-600" />
                    Watch Demo
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </a>
                )}
                {project.cadUrl && (
                  <a
                    href={project.cadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 shadow-2xs hover:bg-slate-50"
                  >
                    <Box className="h-4 w-4 text-indigo-600" />
                    STL / CAD Files
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </a>
                )}
              </section>
            )}

            <PowerSafetyCard
              inputVoltage={project.inputVoltage}
              logicLevel={project.logicLevel}
              powerSource={project.powerSource}
              safetyWarnings={project.safetyWarnings}
            />

            {/* Schematic Viewer */}
            <section>
              <SchematicViewer
                schematicUrl={project.schematicUrl}
                projectTitle={project.title}
              />
            </section>

            {/* Pinout Wiring Table */}
            {pinouts.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
                  <Cable className="h-4 w-4 text-brand-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Pinout Wiring Table
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Module / Sensor</th>
                        <th className="px-4 py-2.5">Module Pin</th>
                        <th className="px-4 py-2.5">MCU Pin</th>
                        <th className="px-4 py-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pinouts.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {row.module}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                            {row.pin}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs font-semibold text-brand-700">
                            {row.targetPin}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">
                            {row.notes ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {project.codeSnippet && (
              <CodeBlock
                code={project.codeSnippet}
                language={project.codeLanguage}
                libraries={project.requiredLibraries}
              />
            )}

            {/* Markdown Guide */}
            {project.markdownGuide && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  <h2 className="text-base font-bold text-slate-900">Build Guide</h2>
                </div>
                <SafeMarkdown content={project.markdownGuide} />
              </section>
            )}
          </div>
        )}
      </main>
  );
}
