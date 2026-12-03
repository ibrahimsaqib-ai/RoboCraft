import Link from "next/link";
import { Cpu } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-80"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Cpu className="h-4 w-4" />
          </span>
          <span className="text-base font-semibold tracking-tight">RoboCraft</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm font-medium text-slate-600 sm:gap-2">
          <Link
            href="/"
            className="rounded-lg px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Discover
          </Link>
          <Link
            href="/bookmarks"
            className="hidden rounded-lg px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
          >
            Bookmarks
          </Link>
          <Link
            href="/login"
            className="rounded-lg px-3 py-1.5 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Sign in
          </Link>
          <Link
            href="/submit"
            className="ml-1 rounded-lg bg-slate-900 px-3.5 py-1.5 text-white transition-colors hover:bg-slate-800"
          >
            Publish
          </Link>
        </nav>
      </div>
    </header>
  );
}
