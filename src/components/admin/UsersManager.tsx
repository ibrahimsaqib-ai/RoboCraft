"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Ban, CheckCircle2, Mail, Search, ShieldCheck, Sparkles, FolderKanban, BadgeCheck } from "lucide-react";

export interface AdminUserRow {
  id: string;
  name: string | null;
  username: string;
  email: string;
  role: "STUDENT" | "MODERATOR" | "ADMIN";
  blocked: boolean;
  createdAt: string;
  projects: number;
  verifications: number;
  blueprints: number;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

const ROLE_STYLES: Record<string, string> = {
  ADMIN: "bg-violet-50 text-violet-700 border-violet-200",
  MODERATOR: "bg-sky-50 text-sky-700 border-sky-200",
  STUDENT: "bg-slate-50 text-slate-600 border-slate-200",
};

export function UsersManager({
  users: initial,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  const [users, setUsers] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | "STUDENT" | "BLOCKED">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "STUDENT" && u.role !== "STUDENT") return false;
      if (filter === "BLOCKED" && !u.blocked) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.name?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [users, query, filter]);

  const toggleBlock = async (u: AdminUserRow) => {
    const next = !u.blocked;
    if (
      next &&
      !window.confirm(
        `Block ${u.name ?? u.username} (${u.email})? They will be signed out and can't publish, verify or use the AI until you unblock them.`
      )
    ) {
      return;
    }
    setBusyId(u.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not update the account.");
      } else {
        setUsers((prev) => prev.map((row) => (row.id === u.id ? { ...row, blocked: next } : row)));
      }
    } catch {
      setError("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const FILTERS = [
    { id: "ALL", label: "All" },
    { id: "STUDENT", label: "Students" },
    { id: "BLOCKED", label: "Blocked" },
  ] as const;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, username or email..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
        />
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
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
      )}

      <p className="text-xs text-slate-500">
        {visible.length} of {users.length} user{users.length === 1 ? "" : "s"}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No users match.
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {visible.map((u) => (
            <li
              key={u.id}
              className={`rounded-2xl border bg-white p-4 shadow-xs ${
                u.blocked ? "border-rose-200" : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/user/${u.username}`}
                      className="truncate text-sm font-bold text-ink hover:underline"
                    >
                      {u.name ?? u.username}
                    </Link>
                    <span className="font-mono text-xs text-slate-500">@{u.username}</span>
                    <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${ROLE_STYLES[u.role]}`}>
                      {u.role === "ADMIN" && <ShieldCheck className="mr-0.5 inline h-3 w-3" />}
                      {u.role.toLowerCase()}
                    </span>
                    {u.blocked && (
                      <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        blocked
                      </span>
                    )}
                  </div>
                  <a
                    href={`mailto:${u.email}`}
                    className="mt-1 inline-flex items-center gap-1.5 break-all text-xs text-slate-500 hover:text-brand-700"
                  >
                    <Mail className="h-3 w-3 shrink-0" />
                    {u.email}
                  </a>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <FolderKanban className="h-3 w-3" /> {u.projects} projects
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BadgeCheck className="h-3 w-3" /> {u.verifications} verified
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> {u.blueprints} blueprints
                    </span>
                    <span>joined {dateFormat.format(new Date(u.createdAt))}</span>
                  </div>
                </div>

                {u.role === "ADMIN" || u.id === currentUserId ? (
                  <span className="shrink-0 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-400">
                    Protected
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleBlock(u)}
                    disabled={busyId === u.id}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      u.blocked
                        ? "border-brand-200 text-brand-700 hover:bg-brand-50"
                        : "border-rose-200 text-rose-700 hover:bg-rose-50"
                    }`}
                  >
                    {u.blocked ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyId === u.id ? "..." : "Unblock"}
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5" />
                        {busyId === u.id ? "..." : "Block"}
                      </>
                    )}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
