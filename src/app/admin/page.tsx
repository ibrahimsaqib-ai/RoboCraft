import { Suspense } from "react";
import Link from "next/link";
import { BarChart3, FolderKanban, Inbox, ShieldAlert, Users } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BackButton } from "@/components/BackButton";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminQueue } from "@/components/admin/AdminQueue";
import { AllProjectsManager, type AdminProjectRow } from "@/components/admin/AllProjectsManager";
import { UsersManager, type AdminUserRow } from "@/components/admin/UsersManager";
import { getAdminStats } from "@/lib/admin-stats";
import { getCurrentUser, isAdmin, isModerator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "queue", label: "Review queue", icon: Inbox },
  { id: "projects", label: "All projects", icon: FolderKanban },
  { id: "users", label: "Users", icon: Users },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string; page?: string }>;
}) {
  return (
    <div className="app-shell min-h-screen text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton fallbackHref="/discover" hideWithoutHistory className="mb-5" />
        <Suspense
          fallback={<div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />}
        >
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string; page?: string }>;
}) {
  const user = await getCurrentUser();

  if (!isAdmin(user)) {
    const moderator = isModerator(user);
    return (
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">
          {moderator ? "Admin dashboard" : "Admin access required"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {moderator
            ? "The dashboard is for admins. You can still open the review queue."
            : "Sign in with the admin account to open the dashboard."}
        </p>
        <Link
          href={moderator ? "/admin/moderation" : "/login?next=/admin"}
          className="mt-5 inline-flex rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-hover"
        >
          {moderator ? "Open review queue" : "Sign in"}
        </Link>
      </div>
    );
  }

  const { tab: tabParam, status, page } = await searchParams;
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : "overview";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Admin dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Platform analytics, the review queue, and every project in one place.
          </p>
        </div>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="Dashboard sections">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = t.id === tab;
          return (
            <Link
              key={t.id}
              href={t.id === "overview" ? "/admin" : `/admin?tab=${t.id}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-8">
        {tab === "overview" && <OverviewTab />}
        {tab === "queue" && (
          <AdminQueue basePath="/admin" baseQuery={{ tab: "queue" }} status={status} page={page} />
        )}
        {tab === "projects" && <ProjectsTab />}
        {tab === "users" && <UsersTab currentUserId={user.id} />}
      </div>
    </>
  );
}

async function OverviewTab() {
  const stats = await getAdminStats();
  return <AdminOverview stats={stats} />;
}

async function ProjectsTab() {
  const projects = await prisma.project.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      sourceType: true,
      status: true,
      domain: true,
      updatedAt: true,
      author: { select: { name: true, username: true } },
    },
  });

  const rows: AdminProjectRow[] = projects.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    sourceType: p.sourceType,
    status: p.status,
    domain: p.domain,
    authorName: p.author?.name ?? p.author?.username ?? null,
    updatedAt: p.updatedAt.toISOString(),
  }));

  return <AllProjectsManager projects={rows} />;
}

async function UsersTab({ currentUserId }: { currentUserId: string }) {
  const users = await prisma.user.findMany({
    orderBy: [{ blocked: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      blocked: true,
      createdAt: true,
      _count: { select: { projects: true, verifications: true, blueprints: true } },
    },
  });

  const rows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    blocked: u.blocked,
    createdAt: u.createdAt.toISOString(),
    projects: u._count.projects,
    verifications: u._count.verifications,
    blueprints: u._count.blueprints,
  }));

  return <UsersManager users={rows} currentUserId={currentUserId} />;
}
