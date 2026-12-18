"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";

/**
 * Offers an AI-designed project built from the parts on the workbench.
 * Prominent when nothing in the catalog is ready to build.
 */
export function GenerateProjectCard({
  componentIds,
  filters,
  prominent,
}: {
  componentIds: string[];
  filters: { difficulty: string; buildTime: string; domain: string };
  prominent: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/projects/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          componentIds,
          difficulty: filters.difficulty || undefined,
          buildTime: filters.buildTime || undefined,
          domain: filters.domain || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as { id?: string; error?: string } | null;
      if (res.status === 401) {
        setNeedsSignIn(true);
        return;
      }
      if (!res.ok || !data?.id) {
        setError(data?.error ?? "The AI couldn't design a project right now. Try again.");
        return;
      }
      router.push(`/blueprints/${data.id}`);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const next = encodeURIComponent(`/discover?parts=${componentIds.join(",")}`);

  return (
    <div
      className={`rounded-xl border p-4 ${
        prominent ? "border-violet-200 bg-violet-50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Sparkles className="h-5 w-5 shrink-0 text-violet-600" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            {prominent ? "Nothing ready to build? Let AI design one." : "Want something new?"}
          </p>
          <p className="text-xs text-slate-600">
            Get a custom project made only from your {componentIds.length}{" "}
            {componentIds.length === 1 ? "part" : "parts"}, with wiring, code and steps.
          </p>
        </div>
        <button
          type="button"
          onClick={generate}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {busy ? "Designing…" : "Generate Custom Project with AI"}
        </button>
      </div>
      {busy && (
        <p className="mt-3 text-xs text-slate-600">
          The AI is designing your project. This usually takes about a minute, so keep this page open.
        </p>
      )}
      {needsSignIn && (
        <p className="mt-3 text-xs text-slate-700">
          A free account is needed for AI projects.{" "}
          <Link href={`/login?next=${next}`} className="font-semibold text-violet-700 underline">
            Sign in
          </Link>{" "}
          or{" "}
          <Link href={`/signup?next=${next}`} className="font-semibold text-violet-700 underline">
            create an account
          </Link>
          .
        </p>
      )}
      {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
