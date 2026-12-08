import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Cable, Package, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CodeBlock } from "@/components/CodeBlock";
import { PowerSafetyCard } from "@/components/PowerSafetyCard";
import { ProjectMentorChat } from "@/components/ProjectMentorChat";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { getCurrentUser } from "@/lib/auth";
import { getBlueprintById } from "@/lib/blueprint-service";

const LABELS: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  WEEKEND: "Weekend (1–2 days)",
  WEEKS: "1–2 Weeks",
  SEMESTER: "Semester / Capstone",
  ROBOTICS: "Robotics",
  IOT: "IoT & Sensor Networks",
  HOME_AUTOMATION: "Home Automation",
  COMPUTER_VISION: "Computer Vision",
  SENSOR_SYSTEMS: "Sensor Systems",
  WEARABLES: "Wearables",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export default function BlueprintPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          href="/discover"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </Link>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}>
          <BlueprintContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function BlueprintContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [found, user] = await Promise.all([getBlueprintById(id), getCurrentUser()]);
  if (!found) notFound();

  const { blueprint: bp, components } = found;
  const byId = new Map(components.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-bold text-amber-900">
            AI generated blueprint. Verify the wiring and voltage levels before powering on.
          </p>
          <p className="mt-1 text-xs text-amber-800">
            An AI designed this from your parts and no human has checked it. Compare every connection
            with each module&apos;s datasheet, and ask the mentor if something looks off.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 font-semibold text-violet-700">
            <Sparkles className="h-3.5 w-3.5" />
            AI Blueprint
          </span>
          {[bp.difficulty, bp.buildTime, bp.domain].map((value) => (
            <span key={value} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700">
              {LABELS[value] ?? value}
            </span>
          ))}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{bp.title}</h1>
        <p className="mt-2 text-sm text-slate-600">{bp.summary}</p>
        <p className="mt-3 text-xs text-slate-400">
          Generated {dateFormat.format(found.createdAt)}
          {found.createdBy ? ` for @${found.createdBy}` : ""}
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <Package className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-bold text-slate-900">Parts you&apos;ll use</h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {bp.bom.map((item) => {
            const component = byId.get(item.componentId);
            return (
              <li key={item.componentId} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                <span className="font-mono text-xs text-slate-500">{item.quantity}×</span>
                <span className="font-medium text-slate-900">{component?.name ?? "Unknown part"}</span>
                {item.notes && <span className="text-xs text-slate-500">{item.notes}</span>}
              </li>
            );
          })}
          {bp.extraParts.map((name) => (
            <li key={name} className="flex flex-wrap items-baseline gap-x-3 px-4 py-2.5 text-sm">
              <span className="font-mono text-xs text-slate-400">+</span>
              <span className="text-slate-700">{name}</span>
              <span className="text-xs text-slate-400">common extra</span>
            </li>
          ))}
        </ul>
      </section>

      <PowerSafetyCard
        inputVoltage={bp.voltageSpecs.inputVoltage || null}
        logicLevel={bp.voltageSpecs.logicLevel}
        powerSource={bp.voltageSpecs.powerSource || null}
        safetyWarnings={bp.safetyWarnings}
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <Cable className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">Pinout Wiring Table</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Module / Sensor</th>
                <th className="px-4 py-2.5">Module Pin</th>
                <th className="px-4 py-2.5">MCU Pin</th>
                <th className="px-4 py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bp.pinoutTable.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{row.module}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{row.pin}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-emerald-700">{row.targetPin}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{row.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <CodeBlock code={bp.codeSnippet} language={bp.codeLanguage} libraries={bp.requiredLibraries} />

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <SafeMarkdown content={bp.markdownGuide} />
      </section>

      <ProjectMentorChat blueprintId={found.id} projectTitle={bp.title} isSignedIn={Boolean(user)} />
    </div>
  );
}
