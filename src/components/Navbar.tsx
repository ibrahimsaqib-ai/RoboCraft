import { Suspense } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import { getCurrentUser } from "@/lib/auth";

const linkClass =
  "whitespace-nowrap rounded-lg px-2 py-1.5 transition-colors hover:bg-slate-100 hover:text-ink sm:px-3";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/75 shadow-[0_1px_12px_-6px_rgb(15_23_42/0.12)] backdrop-blur-md backdrop-saturate-150">
      <span aria-hidden className="nav-glow absolute inset-x-0 -bottom-px h-px" />
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="RoboCraft home"
          className="shrink-0 transition-opacity hover:opacity-80"
        >
          {/* Icon-only on the narrowest screens so the nav never overflows. */}
          <BrandLogo wordmarkClassName="hidden text-base sm:inline" />
        </Link>

        <nav className="flex items-center gap-0.5 text-sm font-medium text-slate-600 sm:gap-2">
          <Link href="/discover" className={linkClass}>
            Discover
          </Link>
          <Link href="/submit" className={`hidden sm:inline-block ${linkClass}`}>
            Publish
          </Link>
          <ThemeToggle />
          {/* The session lives in cookies, so the account area streams in
              behind its own boundary and the rest of the bar stays static. */}
          <Suspense fallback={<AccountPlaceholder />}>
            <NavAccount />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function NavAccount() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
        <Link
          href="/signup"
          className="ml-1 whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-white shadow-sm shadow-brand-700/25 transition-colors hover:bg-ink-hover sm:px-3.5"
        >
          Sign up
        </Link>
      </>
    );
  }

  return (
    <div className="ml-1">
      <UserMenu
        user={{
          username: user.username,
          name: user.name,
          avatarUrl: user.avatarUrl,
          isModerator: user.role === "ADMIN" || user.role === "MODERATOR",
          isAdmin: user.role === "ADMIN",
        }}
      />
    </div>
  );
}

function AccountPlaceholder() {
  return <span aria-hidden className="ml-1 h-8 w-24 animate-pulse rounded-lg bg-slate-100 sm:w-32" />;
}
