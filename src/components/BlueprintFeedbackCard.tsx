"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Lock, ThumbsDown, ThumbsUp } from "lucide-react";

/**
 * "Was this correct?" rating on one AI blueprint. The student picks yes/no and
 * can add a note; it saves to PostgreSQL so we can measure AI accuracy. Guests
 * see a sign-in prompt.
 */
export function BlueprintFeedbackCard({
  blueprintId,
  isSignedIn,
  initialHelpful,
  initialNote,
}: {
  blueprintId: string;
  isSignedIn: boolean;
  initialHelpful: boolean | null;
  initialNote: string;
}) {
  const [helpful, setHelpful] = useState<boolean | null>(initialHelpful);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(nextHelpful: boolean, withNote: string) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback/blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blueprintId, helpful: nextHelpful, note: withNote }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't save your feedback. Try again.");
        return;
      }
      setHelpful(nextHelpful);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Couldn't save your feedback. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const nextPath = encodeURIComponent(`/blueprints/${blueprintId}`);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 className="text-sm font-bold text-slate-900">Was this blueprint correct?</h2>
      <p className="mt-1 text-xs text-slate-500">
        Your feedback helps us measure how accurate the AI is. It never changes the blueprint.
      </p>

      {!isSignedIn ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <Lock className="h-4 w-4 text-slate-500" />
          <span>
            <Link href={`/login?next=${nextPath}`} className="font-semibold text-brand-700 underline">
              Sign in
            </Link>{" "}
            to rate this blueprint.
          </span>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(true, note)}
              aria-pressed={helpful === true}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
                helpful === true
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <ThumbsUp className="h-4 w-4" />
              Yes, it worked
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(false, note)}
              aria-pressed={helpful === false}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
                helpful === false
                  ? "border-rose-300 bg-rose-50 text-rose-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <ThumbsDown className="h-4 w-4" />
              No, something was off
            </button>
          </div>

          {helpful !== null && (
            <div className="mt-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Add a note (optional)
                </span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="What was right or wrong? e.g. the logic level for the sensor was incorrect."
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
                />
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={() => submit(helpful, note)}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                Save note
              </button>
            </div>
          )}

          {saved && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
              <Check className="h-4 w-4" />
              Thanks for the feedback.
            </p>
          )}
          {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
        </>
      )}
    </section>
  );
}
