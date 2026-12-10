import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code2, ExternalLink, ShieldCheck, User } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { prisma } from "@/lib/prisma";
import { SEED_PROJECTS } from "../../../../prisma/seed-data/projects";

export default function UserPortfolioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/discover" className="mb-5" />
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          }
        >
          <PortfolioContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function PortfolioContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  let profile: {
    username: string;
    name: string | null;
    githubUrl: string | null;
    projects: Array<{
      slug: string;
      title: string;
      summary: string;
      difficulty: string;
      verificationsCount: number;
    }>;
  } | null = null;

  if (process.env.DATABASE_URL) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { username },
        include: {
          projects: {
            where: { status: "APPROVED", sourceType: "COMMUNITY" },
            include: { _count: { select: { verifications: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      });
      if (dbUser) {
        profile = {
          username: dbUser.username,
          name: dbUser.name,
          githubUrl: dbUser.githubUrl,
          projects: dbUser.projects.map((p) => ({
            slug: p.slug,
            title: p.title,
            summary: p.summary,
            difficulty: p.difficulty,
            verificationsCount: p._count.verifications,
          })),
        };
      }
    } catch {
      // Fallback below
    }
  }

  if (!profile && username === "robocraft-curator") {
    profile = {
      username: "robocraft-curator",
      name: "RoboCraft Curators",
      githubUrl: "https://github.com/ibrahimsaqib-ai/RoboCraft",
      projects: SEED_PROJECTS.filter((p) => p.sourceType === "COMMUNITY").map(
        (p) => ({
          slug: p.slug,
          title: p.title,
          summary: p.summary,
          difficulty: p.difficulty,
          verificationsCount: 0,
        })
      ),
    };
  }

  if (!profile) {
    notFound();
  }

  const totalVerifications = profile.projects.reduce(
    (sum, p) => sum + p.verificationsCount,
    0
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <User className="h-7 w-7" />
            </span>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {profile.name ?? profile.username}
              </h1>
              <p className="font-mono text-xs text-slate-500">
                @{profile.username}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-center">
              <div className="text-lg font-bold text-slate-900">
                {profile.projects.length}
              </div>
              <div className="text-[11px] text-slate-500">Published Builds</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center">
              <div className="text-lg font-bold text-emerald-700">
                {totalVerifications}
              </div>
              <div className="text-[11px] text-emerald-700">Verifications</div>
            </div>
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Code2 className="h-4 w-4" />
                GitHub
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </a>
            )}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold text-slate-900">
          Verified Hardware Portfolio
        </h2>
        {profile.projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No approved community projects published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {profile.projects.map((p) => (
              <Link
                key={p.slug}
                href={`/projects/${p.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-brand-300 hover:shadow-md"
              >
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{p.difficulty}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {p.verificationsCount} built
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                  {p.summary}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
