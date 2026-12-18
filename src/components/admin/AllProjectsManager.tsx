"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";

export interface AdminProjectRow {
  id: string;
  title: string;
  slug: string;
  sourceType: "CURATED" | "COMMUNITY";
  status: "PENDING" | "APPROVED" | "REJECTED";
  domain: string;
  authorName: string | null;
  updatedAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-sky-50 text-sky-700 border-sky-200",
  APPROVED: "bg-brand-50 text-brand-700 border-brand-200",
  REJECTED: "bg-amber-50 text-amber-800 border-amber-200",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export function AllProjectsManager({ projects: initial }: { projects: AdminProjectRow[] }) {
  const [projects, setProjects] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | "CURATED" | "COMMUNITY" | "PENDING">("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === "CURATED" && p.sourceType !== "CURATED") return false;
      if (filter === "COMMUNITY" && p.sourceType !== "COMMUNITY") return false;
      if (filter === "PENDING" && p.status !== "PENDING") return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.authorName?.toLowerCase().includes(q) ?? false) ||
        p.domain.toLowerCase().includes(q)
      );
    });
  }, [projects, query, filter]);

  const handleDelete = async (p: AdminProjectRow) => {
    if (
      !window.confirm(
        `Delete "${p.title}"? This permanently removes the project, its BOM, verifications and bookmarks. This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingId(p.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/projects/${p.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not delete the project.");
      } else {
        setProjects((prev) => prev.filter((row) => row.id !== p.id));
      }
    } catch {
      setError("Network error while deleting.");
    } finally {
      setDeletingId(null);
    }
  };

  const FILTERS = [
    { id: "ALL", label: "All" },
    { id: "COMMUNITY", label: "Community" },
    { id: "CURATED", label: "Curated" },
    { id: "PENDING", label: "Pending" },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, authors, domains..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <Link
          href="/admin/projects/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add project
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.id
                ? "border-ink bg-ink text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <p className="text-xs text-slate-500">
        {visible.length} of {projects.length} project{projects.length === 1 ? "" : "s"}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No projects match.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((p) => (
            <li
              key={p.id}
              className="flex flex-col items-stretch gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-bold text-ink">{p.title}</h3>
                  <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[p.status]}`}>
                    {p.status.toLowerCase()}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {p.sourceType === "CURATED" ? "curated" : "community"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {p.domain.toLowerCase().replace(/_/g, " ")}
                  {p.authorName ? ` · ${p.authorName}` : ""} · updated {dateFormat.format(new Date(p.updatedAt))}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {p.status === "APPROVED" && (
                  <Link
                    href={`/projects/${p.slug}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    title="View live page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Link
                  href={`/admin/projects/${p.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  disabled={deletingId === p.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingId === p.id ? "..." : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
