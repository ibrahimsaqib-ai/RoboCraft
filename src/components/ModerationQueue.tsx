"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

export interface PendingProjectItem {
  id: string;
  title: string;
  slug: string;
  summary: string;
  difficulty: string;
  buildTime: string;
  domain: string;
  authorUsername: string;
  bomCount: number;
}

export interface PendingComponentReqItem {
  id: string;
  name: string;
  category: string;
  notes: string | null;
  requesterUsername: string;
}

interface ModerationQueueProps {
  initialProjects: PendingProjectItem[];
  initialRequests: PendingComponentReqItem[];
}

export function ModerationQueue({
  initialProjects,
  initialRequests,
}: ModerationQueueProps) {
  const [projects, setProjects] = useState(initialProjects);
  const [requests, setRequests] = useState(initialRequests);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const moderateProject = async (id: string, decision: "APPROVED" | "REJECTED") => {
    setFeedback(null);
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "project",
        id,
        decision,
        rejectionReason: reasons[id] ?? "",
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback(data.error ?? "Moderation action failed.");
      return;
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const moderateRequest = async (id: string, decision: "APPROVED" | "REJECTED") => {
    setFeedback(null);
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
  };

  return (
    <div className="flex flex-col gap-8">
      {feedback && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {feedback}
        </div>
      )}

      {/* Pending Projects */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">
          Pending Community Projects ({projects.length})
        </h2>
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No pending projects in the queue.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <span className="text-xs text-slate-500">
                    by @{p.authorUsername} · {p.bomCount} BOM items
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{p.summary}</p>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder="Rejection feedback (required if rejecting)..."
                    value={reasons[p.id] ?? ""}
                    onChange={(e) =>
                      setReasons((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => moderateProject(p.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateProject(p.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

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
                    onClick={() => moderateRequest(r.id, "APPROVED")}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Approve & Add
                  </button>
                  <button
                    type="button"
                    onClick={() => moderateRequest(r.id, "REJECTED")}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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
