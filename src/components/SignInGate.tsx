import Link from "next/link";
import type { ReactNode } from "react";

/** Card shown to guests on pages that need an account. */
export function SignInGate({ icon, title, body, next }: { icon: ReactNode; title: string; body: string; next: string }) {
  const nextParam = encodeURIComponent(next);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex justify-center text-slate-300">{icon}</div>
      <h2 className="mt-3 text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{body}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link
          href={`/login?next=${nextParam}`}
          className="inline-flex rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink-hover"
        >
          Sign in
        </Link>
        <Link
          href={`/signup?next=${nextParam}`}
          className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Create free account
        </Link>
      </div>
    </div>
  );
}
