"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck } from "lucide-react";

export function BookmarkButton({
  slug,
  initialBookmarked,
}: {
  slug: string;
  initialBookmarked: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleClick = async () => {
    // Flip the label right away, then reconcile with the server (or roll back).
    const previous = bookmarked;
    setBookmarked(!previous);
    setLoading(true);
    setNeedsLogin(false);
    setFailed(false);
    try {
      const res = await fetch(`/api/projects/${slug}/bookmark`, { method: "POST" });
      if (res.status === 401) {
        setBookmarked(previous);
        setNeedsLogin(true);
        return;
      }
      if (!res.ok) {
        setBookmarked(previous);
        setFailed(true);
        return;
      }
      const data = (await res.json()) as { bookmarked: boolean };
      setBookmarked(data.bookmarked);
    } catch {
      setBookmarked(previous);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const next = encodeURIComponent(`/projects/${slug}`);

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={handleClick}
        aria-pressed={bookmarked}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${
          bookmarked
            ? "border-ink bg-ink text-white hover:bg-ink-hover"
            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
        }`}
      >
        {bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        {bookmarked ? "Bookmarked" : "Bookmark"}
      </button>
      {needsLogin && (
        <p className="text-right text-xs text-slate-600">
          <Link href={`/login?next=${next}`} className="font-semibold text-brand-700 underline">
            Sign in
          </Link>{" "}
          or{" "}
          <Link href={`/signup?next=${next}`} className="font-semibold text-brand-700 underline">
            create a free account
          </Link>{" "}
          to save bookmarks.
        </p>
      )}
      {failed && (
        <p className="text-right text-xs text-rose-600">Couldn&apos;t update bookmark. Try again.</p>
      )}
    </div>
  );
}
