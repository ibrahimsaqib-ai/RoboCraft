import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Page size shared by every paginated list (Phase 12). */
export const PAGE_SIZE = 12;

/** Clamps a raw `?page=` value to a 1-based page number. */
export function parsePageParam(value: string | undefined): number {
  const n = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

/**
 * Prev / Next controls that keep the current query string and only swap the
 * `page` value. Renders nothing when a single page holds every row.
 */
export function Pagination({
  page,
  totalCount,
  basePath,
  params = {},
  pageSize = PAGE_SIZE,
}: {
  page: number;
  totalCount: number;
  basePath: string;
  /** Other query params to keep on the Prev / Next links. */
  params?: Record<string, string | undefined>;
  pageSize?: number;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) qs.set(key, value);
    }
    if (target > 1) qs.set("page", String(target));
    const query = qs.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const linkClass =
    "inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:gap-1.5 sm:px-3.5 sm:text-sm";
  const disabledClass =
    "inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-400 sm:gap-1.5 sm:px-3.5 sm:text-sm";

  return (
    <nav
      className="mt-6 flex items-center justify-between gap-3"
      aria-label="Pagination"
    >
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={linkClass} rel="prev">
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled>
          <ChevronLeft className="h-4 w-4" />
          Previous
        </span>
      )}

      <span className="text-xs text-slate-500 sm:text-sm">
        Page {page} of {totalPages}
      </span>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={linkClass} rel="next">
          Next
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled>
          Next
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
