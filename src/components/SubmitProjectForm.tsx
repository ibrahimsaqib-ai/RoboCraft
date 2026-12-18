"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { CatalogComponent } from "@/lib/matching";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { createClient } from "@/lib/supabase/client";
import { CODE_LANGUAGE_LABELS, LOGIC_LEVEL_LABELS } from "@/lib/project-specs";

interface BomDraft {
  component: CatalogComponent;
  quantity: number;
  isOptional: boolean;
  notes: string;
}

interface PinoutDraft {
  module: string;
  pin: string;
  targetPin: string;
  notes: string;
}

/** A saved project, loaded back into the form for editing. */
export interface ProjectDraft {
  title: string;
  summary: string;
  difficulty: string;
  buildTime: string;
  domain: string;
  tags: string[];
  bom: Array<{ componentId: string; quantity: number; isOptional: boolean; notes: string | null }>;
  pinouts: PinoutDraft[];
  markdownGuide: string;
  schematicUrl: string;
  githubUrl: string;
  youtubeUrl: string;
  cadUrl: string;
  inputVoltage: string;
  logicLevel: string;
  powerSource: string;
  safetyWarnings: string[];
  codeSnippet: string;
  codeLanguage: string;
  requiredLibraries: string[];
  // Admin-only: set when editing an existing project in the admin dashboard.
  sourceType?: string;
  sourceSite?: string;
  externalUrl?: string;
  coverImageUrl?: string;
}

interface SubmitProjectFormProps {
  allComponents: CatalogComponent[];
  isAuthenticated: boolean;
  /** Set when the author is fixing a project that is pending or was sent back. */
  editing?: { projectId: string; reviewNote: string | null; draft: ProjectDraft };
  /**
   * Set when the admin is adding or editing a project from the dashboard. The
   * admin publishes straight to the live catalog and can pick the source type
   * (curated external link vs. full native build).
   */
  admin?: { mode: "create" | "edit"; projectId?: string; draft?: ProjectDraft };
}

const DEFAULT_GUIDE =
  "## Overview\nExplain how your build works and any calibration steps.\n\n### Assembly\n1. Wire components according to the pinout table.\n2. Flash firmware and test.";

const MAX_SCHEMATIC_BYTES = 5 * 1024 * 1024; // 5 MB guardrail for 1 GB Supabase cap

export function SubmitProjectForm({
  allComponents,
  isAuthenticated,
  editing,
  admin,
}: SubmitProjectFormProps) {
  const draft = editing?.draft ?? admin?.draft;
  const [sourceType, setSourceType] = useState(draft?.sourceType ?? "CURATED");
  const [sourceSite, setSourceSite] = useState(draft?.sourceSite ?? "");
  const [externalUrl, setExternalUrl] = useState(draft?.externalUrl ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(draft?.coverImageUrl ?? "");
  const isCurated = Boolean(admin) && sourceType === "CURATED";
  const [title, setTitle] = useState(draft?.title ?? "");
  const [summary, setSummary] = useState(draft?.summary ?? "");
  const [difficulty, setDifficulty] = useState(draft?.difficulty ?? "BEGINNER");
  const [buildTime, setBuildTime] = useState(draft?.buildTime ?? "WEEKEND");
  const [domain, setDomain] = useState(draft?.domain ?? "ROBOTICS");
  const [tagsRaw, setTagsRaw] = useState(draft?.tags.join(", ") ?? "");

  const [bomSearch, setBomSearch] = useState("");
  const [bom, setBom] = useState<BomDraft[]>(() => {
    if (!draft) return [];
    const byId = new Map(allComponents.map((c) => [c.id, c]));
    return draft.bom.flatMap((item) => {
      const component = byId.get(item.componentId);
      return component
        ? [{ component, quantity: item.quantity, isOptional: item.isOptional, notes: item.notes ?? "" }]
        : [];
    });
  });

  const [pinouts, setPinouts] = useState<PinoutDraft[]>(
    draft?.pinouts.length ? draft.pinouts : [{ module: "", pin: "", targetPin: "", notes: "" }]
  );
  const [markdownGuide, setMarkdownGuide] = useState(draft?.markdownGuide ?? DEFAULT_GUIDE);
  const [guideTab, setGuideTab] = useState<"write" | "preview">("write");

  const [schematicUrl, setSchematicUrl] = useState(draft?.schematicUrl ?? "");
  const [uploadingSchematic, setUploadingSchematic] = useState(false);
  const [githubUrl, setGithubUrl] = useState(draft?.githubUrl ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(draft?.youtubeUrl ?? "");
  const [cadUrl, setCadUrl] = useState(draft?.cadUrl ?? "");

  const [inputVoltage, setInputVoltage] = useState(draft?.inputVoltage ?? "");
  const [logicLevel, setLogicLevel] = useState(draft?.logicLevel ?? "");
  const [powerSource, setPowerSource] = useState(draft?.powerSource ?? "");
  const [safetyWarningsRaw, setSafetyWarningsRaw] = useState(draft?.safetyWarnings.join("\n") ?? "");

  const [codeSnippet, setCodeSnippet] = useState(draft?.codeSnippet ?? "");
  const [codeLanguage, setCodeLanguage] = useState(draft?.codeLanguage || "ARDUINO_CPP");
  const [librariesRaw, setLibrariesRaw] = useState(draft?.requiredLibraries.join(", ") ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  // Request Component modal state
  const [showReqModal, setShowReqModal] = useState(false);
  const [reqName, setReqName] = useState("");
  const [reqCategory, setReqCategory] = useState("SENSOR");
  const [reqNotes, setReqNotes] = useState("");
  const [reqStatusMsg, setReqStatusMsg] = useState<string | null>(null);

  const bomIds = useMemo(
    () => new Set(bom.map((b) => b.component.id)),
    [bom]
  );

  const bomSuggestions = useMemo(() => {
    const q = bomSearch.trim().toLowerCase();
    if (!q) return [];
    return allComponents
      .filter(
        (c) =>
          !bomIds.has(c.id) &&
          (c.name.toLowerCase().includes(q) ||
            c.aliases.some((a) => a.toLowerCase().includes(q)))
      )
      .slice(0, 6);
  }, [bomSearch, allComponents, bomIds]);

  const handleAddBomItem = (comp: CatalogComponent) => {
    setBom((prev) => [
      ...prev,
      { component: comp, quantity: 1, isOptional: false, notes: "" },
    ]);
    setBomSearch("");
  };

  const handleSchematicUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_SCHEMATIC_BYTES) {
      setError("Schematic file must be 5 MB or smaller.");
      return;
    }

    setUploadingSchematic(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "png";
      const filePath = `schematics/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("schematics")
        .upload(filePath, file, { upsert: false });

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage.from("schematics").getPublicUrl(filePath);
      setSchematicUrl(data.publicUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Schematic upload failed. Ensure Supabase Storage bucket 'schematics' exists, or paste a public URL."
      );
    } finally {
      setUploadingSchematic(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = admin
        ? admin.mode === "edit"
          ? `/api/admin/projects/${admin.projectId}`
          : "/api/admin/projects"
        : editing
          ? `/api/my-projects/${editing.projectId}`
          : "/api/projects";
      const method = admin ? (admin.mode === "edit" ? "PUT" : "POST") : editing ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          difficulty,
          buildTime,
          domain,
          ...(admin
            ? { sourceType, sourceSite, externalUrl, coverImageUrl }
            : {}),
          tags: tagsRaw
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          bom: bom.map((item) => ({
            componentId: item.component.id,
            quantity: item.quantity,
            isOptional: item.isOptional,
            notes: item.notes,
          })),
          pinoutTable: pinouts,
          markdownGuide,
          schematicUrl,
          githubUrl,
          youtubeUrl,
          cadUrl,
          inputVoltage,
          logicLevel,
          powerSource,
          safetyWarnings: safetyWarningsRaw.split("\n"),
          codeSnippet,
          codeLanguage,
          requiredLibraries: librariesRaw.split(","),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        project?: { slug: string };
      };
      if (!res.ok) {
        setError(data.error ?? "Submission failed.");
      } else {
        setSubmittedSlug(data.project?.slug ?? "submitted");
      }
    } catch {
      setError("Network error while submitting project.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestComponent = async () => {
    setReqStatusMsg(null);
    try {
      const res = await fetch("/api/components/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: reqName,
          category: reqCategory,
          notes: reqNotes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setReqStatusMsg(data.error ?? "Could not submit component request.");
      } else {
        setReqStatusMsg("Component request sent to moderators!");
        setReqName("");
        setReqNotes("");
      }
    } catch {
      setReqStatusMsg("Network error sending request.");
    }
  };

  if (submittedSlug) {
    if (admin) {
      return (
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-3 text-xl font-bold text-slate-900">
            {admin.mode === "edit" ? "Project saved" : "Project published"}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {admin.mode === "edit"
              ? "Your changes are live in the catalog."
              : "The project is live in the catalog right away."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/admin?tab=projects"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Back to all projects
            </Link>
            <Link
              href={`/projects/${submittedSlug}`}
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              View project
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-3 text-xl font-bold text-slate-900">
          {editing ? "Changes sent for review!" : "Project Submitted for Review!"}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {editing
            ? "A moderator will check your changes. You'll get an email as soon as it's approved or if anything else needs fixing."
            : "Your project is now waiting for a moderator. You'll get an email once it's approved and live, or if anything needs fixing first."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/my-projects"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            See my projects
          </Link>
          <Link
            href="/discover"
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Back to Discover
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {editing?.reviewNote && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            The moderator asked for these changes
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-amber-900">{editing.reviewNote}</p>
          <p className="mt-2 text-xs text-amber-800">
            Fix them below, then press the button at the bottom to send it back for review.
          </p>
        </div>
      )}
      {!isAuthenticated && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Publishing needs a free account so your project can appear on your
              portfolio. Sign in before you start: the form isn&apos;t saved if you
              leave this page.
            </span>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href="/login?next=/submit"
              className="inline-flex items-center justify-center rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink-hover"
            >
              Sign in
            </Link>
            <Link
              href="/signup?next=/submit"
              className="inline-flex items-center justify-center rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Sign up
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Admin: source type + curated link + cover image */}
      {admin && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
          <h2 className="text-base font-bold text-slate-900">Project type</h2>
          <p className="text-xs text-slate-500">
            Curated links to a guide on another site. Native holds the full build (BOM, schematic,
            code, guide) on RoboCraft. Published projects go live right away.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { value: "CURATED", label: "Curated (external link)" },
              { value: "COMMUNITY", label: "Native (full build)" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSourceType(opt.value)}
                aria-pressed={sourceType === opt.value}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                  sourceType === opt.value
                    ? "border-ink bg-ink text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cover image URL
              </label>
              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              />
            </div>
            {isCurated && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Source site name
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={sourceSite}
                    onChange={(e) => setSourceSite(e.target.value)}
                    placeholder="e.g. Random Nerd Tutorials"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    External guide URL *
                  </label>
                  <input
                    type="url"
                    required={isCurated}
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
                  />
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Basic Info */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">1. Project Overview</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ESP32 Wi-Fi Plant Moisture Monitor"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Concise Summary *
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="What does this system build, and what problem does it solve?"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Estimated Build Time
            </label>
            <select
              value={buildTime}
              onChange={(e) => setBuildTime(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
            >
              <option value="WEEKEND">Weekend Project (1–2 days)</option>
              <option value="WEEKS">Short-Term (1–2 weeks)</option>
              <option value="SEMESTER">Semester / Capstone (1+ months)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Domain
            </label>
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
            >
              <option value="ROBOTICS">Robotics</option>
              <option value="IOT">IoT & Sensor Networks</option>
              <option value="HOME_AUTOMATION">Home Automation</option>
              <option value="COMPUTER_VISION">Computer Vision</option>
              <option value="SENSOR_SYSTEMS">Sensor Systems</option>
              <option value="WEARABLES">Wearables</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="esp32, pid, mqtt"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Canonical BOM Picker */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              2. Bill of Materials (Canonical Parts) *
            </h2>
            <p className="text-xs text-slate-500">
              Select parts from the canonical catalog so students can match your project.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReqModal(true)}
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            + Request Missing Component
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={bomSearch}
            onChange={(e) => setBomSearch(e.target.value)}
            placeholder="Search canonical components to add..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          />
          {bomSuggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              {bomSuggestions.map((comp) => (
                <li key={comp.id}>
                  <button
                    type="button"
                    onClick={() => handleAddBomItem(comp)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50"
                  >
                    <span className="font-medium text-slate-900">{comp.name}</span>
                    <Plus className="h-4 w-4 text-brand-600" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {bom.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            {bom.map((item, idx) => (
              <div
                key={item.component.id}
                className="grid grid-cols-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
              >
                <div className="text-sm font-medium text-slate-900 sm:col-span-4">
                  {item.component.name}
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={item.quantity}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 1;
                      setBom((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: val } : row
                        )
                      );
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    aria-label="Quantity"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-xs text-slate-700 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={item.isOptional}
                    onChange={(e) =>
                      setBom((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, isOptional: e.target.checked } : row
                        )
                      )
                    }
                  />
                  Optional
                </label>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) =>
                      setBom((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, notes: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Notes (optional)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setBom((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-rose-600 hover:text-rose-700"
                    aria-label="Remove component"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Schematic & Links */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">
          3. Schematic & External Links
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Schematic (PNG / JPG / SVG / PDF, max 5 MB)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={schematicUrl}
                onChange={(e) => setSchematicUrl(e.target.value)}
                placeholder="Paste schematic URL or upload file..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
              />
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                {uploadingSchematic ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.svg,.pdf"
                  className="hidden"
                  onChange={(e) => handleSchematicUpload(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              GitHub Repository URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              YouTube Demo URL
            </label>
            <input
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              STL / CAD Enclosure URL
            </label>
            <input
              type="url"
              value={cadUrl}
              onChange={(e) => setCadUrl(e.target.value)}
              placeholder="https://printables.com/... or Thingiverse"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Pinout Table Builder */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            4. Pinout Wiring Table
          </h2>
          <button
            type="button"
            onClick={() =>
              setPinouts((prev) => [
                ...prev,
                { module: "", pin: "", targetPin: "", notes: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Row
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:gap-2">
          {pinouts.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-12 sm:border-0 sm:bg-transparent sm:p-0"
            >
              <input
                type="text"
                placeholder="Module (e.g. HC-SR04)"
                value={row.module}
                onChange={(e) =>
                  setPinouts((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, module: e.target.value } : r
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:col-span-3"
              />
              <input
                type="text"
                placeholder="Module Pin (e.g. TRIG)"
                value={row.pin}
                onChange={(e) =>
                  setPinouts((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, pin: e.target.value } : r
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:col-span-3"
              />
              <input
                type="text"
                placeholder="MCU Pin (e.g. D9)"
                value={row.targetPin}
                onChange={(e) =>
                  setPinouts((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, targetPin: e.target.value } : r
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:col-span-3"
              />
              <input
                type="text"
                placeholder="Notes"
                value={row.notes}
                onChange={(e) =>
                  setPinouts((prev) =>
                    prev.map((r, i) =>
                      i === idx ? { ...r, notes: e.target.value } : r
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:col-span-2"
              />
              <button
                type="button"
                onClick={() =>
                  setPinouts((prev) => prev.filter((_, i) => i !== idx))
                }
                className="flex items-center justify-center text-rose-600 hover:text-rose-700 sm:col-span-1"
                aria-label="Remove pinout row"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Power & Safety */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">5. Power &amp; Safety</h2>
        <p className="text-xs text-slate-500">
          Tell builders exactly how to power this safely. Shown in a card at the top of your
          project page.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="inputVoltage" className="mb-1 block text-xs font-semibold text-slate-700">
              Input voltage
            </label>
            <input
              id="inputVoltage"
              type="text"
              maxLength={80}
              value={inputVoltage}
              onChange={(e) => setInputVoltage(e.target.value)}
              placeholder="e.g. 7–12 V DC into VIN"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="logicLevel" className="mb-1 block text-xs font-semibold text-slate-700">
              Logic level
            </label>
            <select
              id="logicLevel"
              value={logicLevel}
              onChange={(e) => setLogicLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <option value="">Not specified</option>
              {Object.entries(LOGIC_LEVEL_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="powerSource" className="mb-1 block text-xs font-semibold text-slate-700">
              Power source
            </label>
            <input
              id="powerSource"
              type="text"
              maxLength={160}
              value={powerSource}
              onChange={(e) => setPowerSource(e.target.value)}
              placeholder="e.g. 2S 18650 pack into the L298N, USB while programming"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="safetyWarnings" className="mb-1 block text-xs font-semibold text-slate-700">
              Safety warnings (one per line)
            </label>
            <textarea
              id="safetyWarnings"
              rows={3}
              value={safetyWarningsRaw}
              onChange={(e) => setSafetyWarningsRaw(e.target.value)}
              placeholder={"Never connect 5 V signals to ESP32 pins.\nDisconnect the battery before rewiring."}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Firmware */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h2 className="text-base font-bold text-slate-900">6. Firmware</h2>
        <p className="text-xs text-slate-500">
          Optional. Paste the complete sketch so builders can copy it in one click.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="codeLanguage" className="mb-1 block text-xs font-semibold text-slate-700">
              Language
            </label>
            <select
              id="codeLanguage"
              value={codeLanguage}
              onChange={(e) => setCodeLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              {Object.entries(CODE_LANGUAGE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="libraries" className="mb-1 block text-xs font-semibold text-slate-700">
              Required libraries (comma-separated)
            </label>
            <input
              id="libraries"
              type="text"
              value={librariesRaw}
              onChange={(e) => setLibrariesRaw(e.target.value)}
              placeholder="Servo, Adafruit SSD1306"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="codeSnippet" className="mb-1 block text-xs font-semibold text-slate-700">
              Code
            </label>
            <textarea
              id="codeSnippet"
              rows={10}
              maxLength={20000}
              spellCheck={false}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder={"void setup() {\n  // ...\n}\n\nvoid loop() {\n  // ...\n}"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed"
            />
          </div>
        </div>
      </section>

      {/* Markdown Guide */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            7. Build Guide (Markdown){isCurated ? "" : " *"}
          </h2>
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setGuideTab("write")}
              className={`rounded-md px-3 py-1 font-medium ${
                guideTab === "write" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => setGuideTab("preview")}
              className={`rounded-md px-3 py-1 font-medium ${
                guideTab === "preview" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              }`}
            >
              Preview
            </button>
          </div>
        </div>

        {guideTab === "write" ? (
          <textarea
            rows={10}
            required={!isCurated}
            value={markdownGuide}
            onChange={(e) => setMarkdownGuide(e.target.value)}
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed focus:border-brand-500 focus:bg-white focus:outline-none"
          />
        ) : (
          <div className="mt-3 min-h-[220px] rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <SafeMarkdown content={markdownGuide} />
          </div>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || !isAuthenticated}
          className="w-full rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {submitting
            ? "Saving..."
            : admin
              ? admin.mode === "edit"
                ? "Save changes"
                : "Publish project"
              : editing
                ? "Send changes for review"
                : "Submit Project for Moderation"}
        </button>
      </div>

      {/* Request Missing Component Modal */}
      {showReqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Request Component Addition
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Moderators will review and add your part to the canonical catalog.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <input
                type="text"
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="Component name (e.g. VL53L0X LiDAR)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
              <select
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="MCU">Microcontroller</option>
                <option value="SENSOR">Sensor</option>
                <option value="ACTUATOR">Motor / Actuator</option>
                <option value="DRIVER">Driver</option>
                <option value="POWER">Power</option>
                <option value="DISPLAY">Display / Module</option>
                <option value="MISC">Misc</option>
              </select>
              <input
                type="text"
                value={reqNotes}
                onChange={(e) => setReqNotes(e.target.value)}
                placeholder="Datasheet link or notes (optional)"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
              {reqStatusMsg && (
                <p className="text-xs font-medium text-emerald-700">{reqStatusMsg}</p>
              )}
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowReqModal(false);
                    setReqStatusMsg(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handleRequestComponent}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Send Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
