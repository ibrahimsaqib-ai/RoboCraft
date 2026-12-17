import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { AdminQueue } from "@/components/admin/AdminQueue";
import { getCurrentUser, isModerator } from "@/lib/auth";

export default function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/" className="mb-5" />
        <h1 className="text-2xl font-bold tracking-tight text-ink">Review queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Open a submission to check its schematic, code and parts, then approve it or send it back
          with a note. The student is emailed either way.
        </p>
        <div className="mt-6">
          <Suspense
            fallback={<div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />}
          >
            <ModerationContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function ModerationContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const user = await getCurrentUser();

  if (!isModerator(user)) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">Moderator access required</h2>
        <p className="mt-1 text-sm text-slate-600">
          Sign in with an account holding the ADMIN or MODERATOR role to review submissions.
        </p>
        <Link
          href="/login?next=/admin/moderation"
          className="mt-5 inline-flex rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const { status, page } = await searchParams;
  return <AdminQueue basePath="/admin/moderation" status={status} page={page} />;
}
