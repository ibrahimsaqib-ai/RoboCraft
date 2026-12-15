"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

/**
 * Deletes a resource the signed-in user owns after an inline confirm, then
 * refreshes the list (or navigates away). The server re-checks ownership.
 */
export function DeleteButton({
  endpoint,
  label = "Delete",
  confirmLabel = "Confirm delete",
  title = "Delete this?",
  body = "This can't be undone.",
  redirectTo,
  size = "sm",
}: {
  endpoint: string;
  label?: string;
  confirmLabel?: string;
  title?: string;
  body?: string;
  /** Where to go after a successful delete; refreshes in place when omitted. */
  redirectTo?: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pad = size === "md" ? "px-3.5 py-2 text-sm" : "px-3 py-1.5 text-xs";

  async function remove() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error ?? "Couldn't delete. Try again.");
        setLoading(false);
        return;
      }
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.refresh();
      }
    } catch {
      setError("Couldn't delete. Try again.");
      setLoading(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 font-semibold text-rose-700 transition-colors hover:bg-rose-100 ${pad}`}
      >
        <Trash2 className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} />
        {label}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-left">
      <p className="text-sm font-bold text-rose-900">{title}</p>
      <p className="mt-0.5 text-xs text-rose-800">{body}</p>
      {error && <p className="mt-1.5 text-xs font-semibold text-rose-700">{error}</p>}
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={remove}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          {confirmLabel}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setConfirming(false);
            setError(null);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
