import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, PencilLine } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SignInGate } from "@/components/SignInGate";
import { SubmitProjectForm, type ProjectDraft } from "@/components/SubmitProjectForm";
import { getComponentsCatalog } from "@/lib/catalog-service";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/my-projects"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          My projects
        </Link>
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
  if (!user) {
    return (
      <SignInGate
        icon={<PencilLine className="h-10 w-10" />}
        title="Sign in to edit your project"
        body="Only the author can change a submission."
        next={`/my-projects/${id}/edit`}
      />
    );
  }

  const [project, catalog] = await Promise.all([
    prisma.project.findFirst({
      where: { id, authorId: user.id },
      include: { components: { select: { componentId: true, quantity: true, isOptional: true, notes: true } } },
    }),
    getComponentsCatalog(),
  ]);
  if (!project) notFound();

  if (project.status === "APPROVED") {
    return (
      <div className="rounded-2xl border border-brand-200 bg-white p-8 text-center shadow-xs">
        <CheckCircle2 className="mx-auto h-10 w-10 text-brand-600" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">This project is already live</h1>
        <p className="mt-1 text-sm text-slate-600">Approved projects can&apos;t be edited here.</p>
        <Link
          href={`/projects/${project.slug}`}
          className="mt-5 inline-flex rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-hover"
        >
          View it
        </Link>
      </div>
    );
  }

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
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {project.status === "REJECTED" ? "Fix and resubmit" : "Edit your submission"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Saving sends the project back to the review queue.
        </p>
      </div>
      <SubmitProjectForm
        allComponents={catalog.components}
        isAuthenticated
        editing={{
          projectId: project.id,
          reviewNote: project.status === "REJECTED" ? project.rejectionReason : null,
          draft,
        }}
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
