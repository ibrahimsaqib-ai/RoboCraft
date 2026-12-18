"use client";

import { useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export interface ReviewCheck {
  id: string;
  label: string;
  /** What the automatic checks found, shown next to the item. */
  hint: string;
  ok: boolean;
}

type EmailOutcome = "sent" | "failed" | "not_configured" | "no_author";

const EMAIL_MESSAGES: Record<EmailOutcome, string> = {
  sent: "The student has been emailed.",
  failed: "The email couldn't be sent, so let the student know another way.",
  not_configured: "Email isn't set up yet, so no email went out.",
  no_author: "This project has no author account, so no email went out.",
};

/**
 * The moderator's checklist and decision buttons for one pending project.
 * Approving needs every item ticked; rejecting needs a note, which is
 * emailed to the student. Enter sends the note, Shift+Enter adds a line.
 */
export function ReviewPanel({ projectId, checks }: { projectId: string; checks: ReviewCheck[] }) {
  const router = useRouter();
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ decision: "APPROVED" | "REJECTED"; email: EmailOutcome } | null>(
    null
  );

  const allTicked = checks.every((c) => ticked[c.id]);
  const noteReady = note.trim().length >= 10;

  async function decide(decision: "APPROVED" | "REJECTED") {
    if (busy) return;
    if (decision === "APPROVED" && !allTicked) return;
    if (decision === "REJECTED" && !noteReady) {
      setError("Write a short note (10+ characters) so the student knows what to fix.");
      return;
    }
    setBusy(decision);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "project",
          id: projectId,
          decision,
          rejectionReason: decision === "REJECTED" ? note : "",
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string; email?: EmailOutcome } | null;
      if (!res.ok) {
        setError(data?.error ?? "The decision couldn't be saved. Try again.");
        return;
      }
      setDone({ decision, email: data?.email ?? "failed" });
      router.refresh();
    } catch {
      setError("Network error. The decision wasn't saved.");
    } finally {
      setBusy(null);
    }
  }

  function onNoteKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void decide("REJECTED");
    }
  }

  if (done) {
    const approved = done.decision === "APPROVED";
    return (
      <div
        className={`rounded-2xl border p-5 ${
          approved ? "border-brand-200 bg-brand-50" : "border-amber-200 bg-amber-50"
        }`}
        role="status"
      >
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          {approved ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-brand-600" />
          ) : (
            <XCircle className="h-4.5 w-4.5 text-amber-600" />
          )}
          {approved ? "Approved: the project is live." : "Sent back to the student for changes."}
        </p>
        <p className="mt-1.5 text-sm text-slate-700">{EMAIL_MESSAGES[done.email]}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div>
        <h2 className="text-sm font-bold text-ink">Review checklist</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Tick each item once you&apos;ve checked it. Approving needs every item ticked.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {checks.map((check) => (
            <li key={check.id}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-3 py-2.5 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={Boolean(ticked[check.id])}
                  onChange={(e) => setTicked((prev) => ({ ...prev, [check.id]: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-800">{check.label}</span>
                  <span className={`block text-xs ${check.ok ? "text-slate-500" : "text-amber-700"}`}>
                    {check.hint}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => void decide("APPROVED")}
        disabled={!allTicked || busy !== null}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
      >
        {busy === "APPROVED" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        Approve and publish
      </button>

      <div className="border-t border-slate-100 pt-4">
        <label htmlFor="review-note" className="text-sm font-bold text-ink">
          Reject with a note
        </label>
        <p className="mt-0.5 text-xs text-slate-500">
          Explain what to fix. The student gets this by email with a link to edit and resubmit.
        </p>
        <textarea
          id="review-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={onNoteKeyDown}
          rows={4}
          maxLength={2000}
          placeholder="e.g. The schematic is missing the motor driver wiring, and the code doesn't match the pinout (TRIG is on D9, not D7)."
          className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
        />
        <div className="mt-2 flex flex-col items-stretch justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
          <span className="text-[11px] text-slate-400">Press Enter to send. Hold Shift and press Enter for a new line.</span>
          <button
            type="button"
            onClick={() => void decide("REJECTED")}
            disabled={!noteReady || busy !== null}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy === "REJECTED" ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
            Reject
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}
    </div>
  );
}
