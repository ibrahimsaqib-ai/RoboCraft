"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronDown, FolderKanban, LayoutDashboard, LogOut, Settings, ShieldCheck, Upload, User } from "lucide-react";

export interface UserMenuUser {
  username: string;
  name: string | null;
  avatarUrl: string | null;
  isModerator: boolean;
  isAdmin: boolean;
}

export function UserMenu({ user }: { user: UserMenuUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 hover:text-ink";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300"
      >
        <Avatar user={user} />
        <span className="hidden max-w-[9rem] truncate sm:inline">@{user.username}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="border-b border-slate-100 px-3 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold text-ink">
              {user.name ?? user.username}
            </p>
            <p className="truncate font-mono text-xs text-slate-500">@{user.username}</p>
          </div>
          <div className="flex flex-col py-1">
            <Link role="menuitem" href={`/user/${user.username}`} className={itemClass} onClick={() => setOpen(false)}>
              <User className="h-4 w-4 text-slate-400" />
              My portfolio
            </Link>
            <Link role="menuitem" href="/bookmarks" className={itemClass} onClick={() => setOpen(false)}>
              <Bookmark className="h-4 w-4 text-slate-400" />
              Bookmarks
            </Link>
            <Link role="menuitem" href="/my-projects" className={itemClass} onClick={() => setOpen(false)}>
              <FolderKanban className="h-4 w-4 text-slate-400" />
              My projects
            </Link>
            <Link role="menuitem" href="/submit" className={itemClass} onClick={() => setOpen(false)}>
              <Upload className="h-4 w-4 text-slate-400" />
              Publish a project
            </Link>
            {user.isAdmin ? (
              <Link role="menuitem" href="/admin" className={itemClass} onClick={() => setOpen(false)}>
                <LayoutDashboard className="h-4 w-4 text-slate-400" />
                Admin dashboard
              </Link>
            ) : (
              user.isModerator && (
                <Link role="menuitem" href="/admin/moderation" className={itemClass} onClick={() => setOpen(false)}>
                  <ShieldCheck className="h-4 w-4 text-slate-400" />
                  Review queue
                </Link>
              )
            )}
            <Link role="menuitem" href="/settings" className={itemClass} onClick={() => setOpen(false)}>
              <Settings className="h-4 w-4 text-slate-400" />
              Settings
            </Link>
          </div>
          <form action="/auth/signout" method="post" className="border-t border-slate-100 pt-1">
            <button type="submit" role="menuitem" className={itemClass}>
              <LogOut className="h-4 w-4 text-slate-400" />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function Avatar({ user }: { user: UserMenuUser }) {
  if (user.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- external OAuth avatar
      <img
        src={user.avatarUrl}
        alt=""
        width={28}
        height={28}
        referrerPolicy="no-referrer"
        className="h-7 w-7 rounded-full bg-slate-100 object-cover"
      />
    );
  }
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold uppercase text-brand-700">
      {(user.name ?? user.username).charAt(0)}
    </span>
  );
}
