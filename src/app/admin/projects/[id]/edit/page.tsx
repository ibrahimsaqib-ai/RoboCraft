import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { SubmitProjectForm, type ProjectDraft } from "@/components/SubmitProjectForm";
import { getComponentsCatalog } from "@/lib/catalog-service";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function AdminEditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/admin?tab=projects" className="mb-5" />
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
          <EditContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function EditContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!isAdmin(user)) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Admin access required</h1>
        <p className="mt-1 text-sm text-slate-600">Only the admin can edit projects here.</p>
      </div>
    );
  }

  const [project, catalog] = await Promise.all([
    prisma.project.findUnique({
      where: { id },
      include: {
        components: { select: { componentId: true, quantity: true, isOptional: true, notes: true } },
      },
    }),
    getComponentsCatalog(),
  ]);
  if (!project) notFound();

  const draft: ProjectDraft = {
    title: project.title,
    summary: project.summary,
    difficulty: project.difficulty,
    buildTime: project.buildTime,
    domain: project.domain,
    tags: project.tags,
    bom: project.components,
    pinouts: readPinouts(project.pinoutTable),
    markdownGuide: project.markdownGuide ?? "",
    schematicUrl: project.schematicUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    youtubeUrl: project.youtubeUrl ?? "",
    cadUrl: project.cadUrl ?? "",
    inputVoltage: project.inputVoltage ?? "",
    logicLevel: project.logicLevel ?? "",
    powerSource: project.powerSource ?? "",
    safetyWarnings: project.safetyWarnings,
    codeSnippet: project.codeSnippet ?? "",
    codeLanguage: project.codeLanguage ?? "",
    requiredLibraries: project.requiredLibraries,
    sourceType: project.sourceType,
    sourceSite: project.sourceSite ?? "",
    externalUrl: project.externalUrl ?? "",
    coverImageUrl: project.coverImageUrl ?? "",
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit project</h1>
        <p className="mt-1 text-sm text-slate-600">
          Changes save straight to the live catalog — the project keeps its current status and URL.
        </p>
      </div>
      <SubmitProjectForm
        allComponents={catalog.components}
        isAuthenticated
        admin={{ mode: "edit", projectId: project.id, draft }}
      />
    </>
  );
}

function readPinouts(value: unknown): ProjectDraft["pinouts"] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return value
    .filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
    .map((row) => ({
      module: text(row.module),
      pin: text(row.pin),
      targetPin: text(row.targetPin),
      notes: text(row.notes),
    }));
}
