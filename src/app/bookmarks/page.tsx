import { Suspense } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { Pagination, PAGE_SIZE, parsePageParam } from "@/components/Pagination";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/discover" className="mb-5" />
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
          Saved Bookmarks
        </h1>
        <Suspense
          fallback={
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          }
        >
          <BookmarksContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function BookmarksContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          Sign in to view your bookmarks
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Save robotics and embedded projects to revisit later.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link
            href="/login?next=/bookmarks"
            className="inline-flex rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-ink-hover"
          >
            Sign in
          </Link>
          <Link
            href="/signup?next=/bookmarks"
            className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Create free account
          </Link>
        </div>
      </div>
    );
  }

  const { page: pageParam } = await searchParams;
  const page = parsePageParam(pageParam);

  const [bookmarks, total] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId: user.id },
      include: {
        project: {
          select: {
            id: true,
            slug: true,
            title: true,
            summary: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.bookmark.count({ where: { userId: user.id } }),
  ]);

  if (total === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        You haven&apos;t bookmarked any projects yet.
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {bookmarks.map(({ project }) => (
          <Link
            key={project.id}
            href={`/projects/${project.slug}`}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-brand-300 hover:shadow-md"
          >
            <h2 className="text-base font-bold text-slate-900">{project.title}</h2>
            <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
              {project.summary}
            </p>
          </Link>
        ))}
      </div>
      <Pagination page={page} totalCount={total} basePath="/bookmarks" />
    </>
  );
}
