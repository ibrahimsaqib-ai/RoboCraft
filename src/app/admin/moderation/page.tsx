import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ModerationQueue } from "@/components/ModerationQueue";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function ModerationPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
          Admin & Moderator Queue
        </h1>
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          }
        >
          <ModerationContent />
        </Suspense>
      </main>
    </div>
  );
}

async function ModerationContent() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "ADMIN" && user.role !== "MODERATOR")) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          Moderator Access Required
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Sign in with an account holding ADMIN or MODERATOR role to review pending
          submissions.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const [pendingProjects, pendingRequests] = await Promise.all([
    prisma.project.findMany({
      where: { status: "PENDING" },
      include: {
        author: { select: { username: true } },
        _count: { select: { components: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.componentRequest.findMany({
      where: { status: "PENDING" },
      include: { user: { select: { username: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <ModerationQueue
      initialProjects={pendingProjects.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        summary: p.summary,
        difficulty: p.difficulty,
        buildTime: p.buildTime,
        domain: p.domain,
        authorUsername: p.author?.username ?? "unknown",
        bomCount: p._count.components,
      }))}
      initialRequests={pendingRequests.map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        notes: r.notes,
        requesterUsername: r.user.username,
      }))}
    />
  );
}
