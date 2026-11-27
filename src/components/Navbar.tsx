import Link from "next/link";
import { Cpu, Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
              <Cpu className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">RoboCraft</span>
          </Link>
          <span className="hidden items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            100% Free · No Login Required
          </span>
        </div>

        <nav className="flex items-center gap-3 text-sm font-medium text-slate-600 sm:gap-4">
          <Link
            href="/"
            className="rounded-md px-2.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Discover
          </Link>
          <Link
            href="/bookmarks"
            className="hidden rounded-md px-2.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
          >
            Bookmarks
          </Link>
          <Link
            href="/login"
            className="rounded-md px-2.5 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Sign In
          </Link>
          <Link
            href="/submit"
            className="rounded-md bg-slate-900 px-3.5 py-1.5 text-white transition-colors hover:bg-slate-800"
          >
            Publish Project
          </Link>
        </nav>
      </div>
    </header>
  );
}
