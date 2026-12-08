import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mail, ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CodeBlock } from "@/components/CodeBlock";
import { PowerSafetyCard } from "@/components/PowerSafetyCard";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { SchematicViewer } from "@/components/SchematicViewer";
import { ReviewPanel, type ReviewCheck } from "@/components/ReviewPanel";
import { getCurrentUser, isModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  PENDING: { label: "Waiting for review", className: "bg-sky-50 text-sky-700 border-sky-200" },
  APPROVED: { label: "Approved · live", className: "bg-brand-50 text-brand-700 border-brand-200" },
  REJECTED: { label: "Sent back for changes", className: "bg-amber-50 text-amber-800 border-amber-200" },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default function AdminProjectReviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/admin/moderation"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to the review queue
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
          <ReviewContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function ReviewContent({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!isModerator(user)) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Moderator access required</h1>
        <p className="mt-1 text-sm text-slate-600">Only admins and moderators can review submissions.</p>
      </div>
    );
  }

  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      author: { select: { username: true, name: true, email: true, createdAt: true } },
      components: {
        include: { component: { select: { name: true, category: true } } },
        orderBy: [{ isOptional: "asc" }, { component: { name: "asc" } }],
      },
      reviews: {
        include: { reviewer: { select: { username: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!project || project.sourceType !== "COMMUNITY") notFound();

  const pinouts = Array.isArray(project.pinoutTable)
    ? (project.pinoutTable as Array<{ module?: string; pin?: string; targetPin?: string; notes?: string }>)
    : [];
  const requiredParts = project.components.filter((c) => !c.isOptional).length;
  const hasPower = Boolean(project.inputVoltage || project.logicLevel || project.powerSource);
  const status = STATUS_STYLES[project.status];

  const checks: ReviewCheck[] = [
    {
      id: "schematic",
      label: "Schematic is attached and readable",
      ok: Boolean(project.schematicUrl),
      hint: project.schematicUrl ? "A schematic file is attached." : "No schematic attached.",
    },
    {
      id: "bom",
      label: "Every component in the schematic is in the BOM",
      ok: requiredParts > 0,
      hint: `${project.components.length} parts listed, ${requiredParts} required.`,
    },
    {
      id: "pinout",
      label: "Pinout matches the schematic and the code",
      ok: pinouts.length > 0,
      hint: pinouts.length ? `${pinouts.length} pinout rows.` : "No pinout table.",
    },
    {
      id: "code",
      label: "Code is complete and matches the wiring",
      ok: Boolean(project.codeSnippet || project.githubUrl),
      hint: project.codeSnippet
        ? `${project.codeSnippet.split("\n").length} lines of code${project.githubUrl ? " plus a GitHub repo" : ""}.`
        : project.githubUrl
          ? "No inline code, but a GitHub repo is linked."
          : "No code and no GitHub repo.",
    },
    {
      id: "power",
      label: "Power and voltage are safe and specified",
      ok: hasPower,
      hint: hasPower
        ? `${project.safetyWarnings.length} safety warnings listed.`
        : "No input voltage, logic level or power source given.",
    },
    {
      id: "guide",
      label: "The build guide is clear enough to follow",
      ok: (project.markdownGuide?.length ?? 0) >= 200,
      hint: `${(project.markdownGuide?.length ?? 0).toLocaleString("en-US")} characters.`,
    },
  ];

  const links = [
    { label: "GitHub", url: project.githubUrl },
    { label: "Video", url: project.youtubeUrl },
    { label: "CAD / enclosure", url: project.cadUrl },
  ].filter((l): l is { label: string; url: string } => Boolean(l.url));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-md border px-2.5 py-1 font-semibold ${status.className}`}>
              {status.label}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
              {project.difficulty.toLowerCase()} · {project.buildTime.toLowerCase()} ·{" "}
              {project.domain.toLowerCase().replace("_", " ")}
            </span>
            {project.reviews.length > 0 && project.status === "PENDING" && (
              <span className="rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 font-semibold text-violet-700">
                Resubmission #{project.reviews.length}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink">{project.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.summary}</p>
          {project.tags.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                  #{tag}
                </span>
              ))}
            </p>
          )}
          {project.status === "APPROVED" && (
            <Link
              href={`/projects/${project.slug}`}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
            >
              View the live page <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </section>

        <Section title={`Bill of materials (${project.components.length})`}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2 font-semibold">Component</th>
                <th className="px-4 py-2 font-semibold">Qty</th>
                <th className="px-4 py-2 font-semibold">Needed</th>
                <th className="px-4 py-2 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {project.components.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 font-medium text-slate-800">{item.component.name}</td>
                  <td className="px-4 py-2 text-slate-600">×{item.quantity}</td>
                  <td className="px-4 py-2 text-slate-600">{item.isOptional ? "Optional" : "Required"}</td>
                  <td className="px-4 py-2 text-slate-500">{item.notes ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <SchematicViewer schematicUrl={project.schematicUrl} projectTitle={project.title} />

        <PowerSafetyCard
          inputVoltage={project.inputVoltage}
          logicLevel={project.logicLevel}
          powerSource={project.powerSource}
          safetyWarnings={project.safetyWarnings}
        />
        {!hasPower && project.safetyWarnings.length === 0 && (
          <Missing>No power or safety information was given.</Missing>
        )}

        <Section title={`Pinout (${pinouts.length})`}>
          {pinouts.length === 0 ? (
            <p className="px-4 py-3 text-sm text-amber-700">No pinout table was given.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-semibold">Module</th>
                  <th className="px-4 py-2 font-semibold">Pin</th>
                  <th className="px-4 py-2 font-semibold">MCU pin</th>
                  <th className="px-4 py-2 font-semibold">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pinouts.map((row, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 text-slate-800">{row.module}</td>
                    <td className="px-4 py-2 font-mono text-xs text-slate-600">{row.pin}</td>
                    <td className="px-4 py-2 font-mono text-xs font-semibold text-brand-700">{row.targetPin}</td>
                    <td className="px-4 py-2 text-slate-500">{row.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {project.codeSnippet ? (
          <CodeBlock
            code={project.codeSnippet}
            language={project.codeLanguage}
            libraries={project.requiredLibraries}
          />
        ) : (
          <Missing>No inline code was given{project.githubUrl ? " (a GitHub repo is linked below)" : ""}.</Missing>
        )}

        <Section title="Build guide">
          <div className="space-y-3 px-5 py-4">
            {project.markdownGuide ? (
              <SafeMarkdown content={project.markdownGuide} />
            ) : (
              <p className="text-sm text-amber-700">No build guide.</p>
            )}
          </div>
        </Section>

        {links.length > 0 && (
          <Section title="Links">
            <ul className="divide-y divide-slate-100">
              {links.map((link) => (
                <li key={link.label} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="text-slate-500">{link.label}</span>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-brand-700 hover:underline"
                  >
                    <span className="truncate">{link.url}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      <aside className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-ink">Submitted by</h2>
          {project.author ? (
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Name</dt>
                <dd className="font-medium text-slate-800">
                  {project.author.name ?? project.author.username}{" "}
                  <Link href={`/user/${project.author.username}`} className="text-slate-500 hover:underline">
                    @{project.author.username}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd>
                  <a
                    href={`mailto:${project.author.email}`}
                    className="inline-flex items-center gap-1.5 break-all font-medium text-brand-700 hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {project.author.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Member since</dt>
                <dd className="text-slate-700">{dateFormat.format(project.author.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {project.reviews.length > 0 ? "Last resubmitted" : "Submitted"}
                </dt>
                <dd className="text-slate-700">{dateFormat.format(project.submittedAt)}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-slate-500">The author&apos;s account was deleted.</p>
          )}
        </section>

        {project.status === "PENDING" ? (
          <ReviewPanel projectId={project.id} checks={checks} />
        ) : (
          <section className={`rounded-2xl border p-5 text-sm ${status.className}`}>
            <p className="font-bold">{status.label}</p>
            {project.status === "REJECTED" && (
              <p className="mt-1">Waiting for the student to fix it and resubmit.</p>
            )}
          </section>
        )}

        {project.reviews.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-ink">Review history</h2>
            <ol className="mt-3 flex flex-col gap-3">
              {project.reviews.map((review) => (
                <li key={review.id} className="border-l-2 border-slate-200 pl-3 text-sm">
                  <p className="font-semibold text-slate-800">
                    {review.decision === "APPROVED" ? "Approved" : "Rejected"}
                    <span className="font-normal text-slate-500">
                      {" "}
                      by @{review.reviewer?.username ?? "deleted"} · {dateFormat.format(review.createdAt)}
                    </span>
                  </p>
                  {review.note && <p className="mt-1 whitespace-pre-wrap text-slate-600">{review.note}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    {review.emailSent ? "Email sent" : "No email sent"}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <h2 className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-ink">{title}</h2>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

function Missing({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      {children}
    </p>
  );
}
