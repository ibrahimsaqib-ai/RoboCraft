"use client";

import { useEffect, useSyncExternalStore, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SIGNED_IN_HOME, VISITOR_ONLY_PATHS, hasSessionCookie } from "@/lib/session-cookie";

// Which site page sits at each position of this tab's browser history, keyed
// by the Navigation API's entry index. Kept in sessionStorage so a reload
// keeps it, and cleared on a fresh visit (typed URL, email link, new tab) or a
// sign-in, so Back never leaves the site or returns to the sign-in form.
const PAGES_KEY = "robocraft-history-pages";

type HistoryPages = Record<string, string>;

interface NavigationLike extends EventTarget {
  currentEntry: { index: number } | null;
}

function navigationApi(): NavigationLike | null {
  if (typeof window === "undefined") return null;
  const nav = (window as Window & { navigation?: NavigationLike }).navigation;
  return nav?.currentEntry ? nav : null;
}

function readPages(): HistoryPages {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(PAGES_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? (parsed as HistoryPages) : {};
  } catch {
    return {};
  }
}

const listeners = new Set<() => void>();

function writePages(pages: HistoryPages) {
  try {
    sessionStorage.setItem(PAGES_KEY, JSON.stringify(pages));
  } catch {
    // Storage blocked: Back falls back to its parent page.
  }
  listeners.forEach((notify) => notify());
}

/** Call right after signing in, so Back starts fresh from the next page. */
export function resetNavigationHistory() {
  writePages({});
}

let trackedFirstPage = false;

/** Mounted once in the root layout to record in-app navigation. */
export function NavigationTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const index = navigationApi()?.currentEntry?.index;
    if (index === undefined) return;

    let pages = readPages();
    if (!trackedFirstPage) {
      trackedFirstPage = true;
      const entry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (!entry || entry.type === "navigate") pages = {};
    }
    if (pages[index] !== pathname) writePages({ ...pages, [index]: pathname });
  }, [pathname]);

  return null;
}

// Next keeps recently visited pages mounted but hidden, so a Back button must
// re-check whenever the history moves instead of trusting its last render.
function subscribe(notify: () => void) {
  const nav = navigationApi();
  listeners.add(notify);
  nav?.addEventListener("currententrychange", notify);
  return () => {
    listeners.delete(notify);
    nav?.removeEventListener("currententrychange", notify);
  };
}

/** The site page one step back in this tab's history, or null to use the fallback. */
function previousPage(): string | null {
  const index = navigationApi()?.currentEntry?.index;
  if (!index) return null;
  const previous = readPages()[index - 1] ?? null;
  if (previous && VISITOR_ONLY_PATHS.has(previous) && hasSessionCookie()) return null;
  return previous;
}

/**
 * Returns to the previous page on this site, or to `fallbackHref` when the
 * page was opened directly. Signed-in users are never sent back to the
 * landing page or the sign-in forms. It is a real link, so it works before
 * hydration.
 *
 * `hideWithoutHistory` is for a signed-in user's home page, where the
 * fallback would lead nowhere new: the button shows only after in-app
 * navigation.
 */
export function BackButton({
  fallbackHref,
  hideWithoutHistory = false,
  className = "",
}: {
  fallbackHref: string;
  hideWithoutHistory?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const hasPrevious = useSyncExternalStore(
    subscribe,
    () => previousPage() !== null,
    () => false
  );

  if (hideWithoutHistory && !hasPrevious) return null;

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (previousPage()) {
      router.back();
    } else if (VISITOR_ONLY_PATHS.has(fallbackHref) && hasSessionCookie()) {
      router.push(SIGNED_IN_HOME);
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <Link
      href={fallbackHref}
      onClick={onClick}
      className={`group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:border-slate-300 hover:text-slate-900 ${className}`}
    >
      <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
      Back
    </Link>
  );
}

/**
 * On the landing page: a signed-in user who arrives through the browser's
 * own Back button (served from cache, so the server redirect never runs) is
 * moved on into the app. Routed through /post-login so admins land on their
 * dashboard and everyone else on Discover.
 */
export function LeaveLandingIfSignedIn() {
  const router = useRouter();

  useEffect(() => {
    if (hasSessionCookie()) router.replace("/post-login");
  }, [router]);

  return null;
}
