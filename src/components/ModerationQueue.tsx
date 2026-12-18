"use client";

import { useState } from "react";

export interface PendingComponentReqItem {
  id: string;
  name: string;
  category: string;
  notes: string | null;
  requesterUsername: string;
}

interface ModerationQueueProps {
  initialRequests: PendingComponentReqItem[];
}

/** Approve or reject requests to add a component to the catalog. */
export function ModerationQueue({ initialRequests }: ModerationQueueProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const moderateRequest = async (id: string, decision: "APPROVED" | "REJECTED") => {
    // Ignore repeat clicks while a decision for this row is already in flight.
    if (busyId) return;
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "componentRequest",
          id,
          decision,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(data.error ?? "Request moderation failed.");
        return;
      }
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setFeedback("Request moderation failed. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {feedback && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {feedback}
        </div>
      )}

      {/* Pending Component Requests */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">
          Component Addition Requests ({requests.length})
        </h2>
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No pending component requests.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{r.name}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {r.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Requested by @{r.requesterUsername}
                    {r.notes ? ` · ${r.notes}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => moderateRequest(r.id, "APPROVED")}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busyId === r.id ? "Working…" : "Approve & Add"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => moderateRequest(r.id, "REJECTED")}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
