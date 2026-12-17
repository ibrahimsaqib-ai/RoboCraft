import { ProjectStatus, RequestStatus, SourceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface DayPoint {
  /** ISO date (YYYY-MM-DD) at UTC midnight. */
  date: string;
  count: number;
}

export interface TrendSeries {
  label: string;
  points: DayPoint[];
  total: number;
}

export interface DomainSlice {
  domain: string;
  label: string;
  count: number;
}

export interface AdminStats {
  totals: {
    users: number;
    blockedUsers: number;
    projects: number;
    approvedProjects: number;
    pendingProjects: number;
    communityProjects: number;
    curatedProjects: number;
    blueprints: number;
    verifications: number;
    bookmarks: number;
    pendingRequests: number;
    aiRequests: number;
  };
  trends: TrendSeries[];
  byDomain: DomainSlice[];
  windowDays: number;
}

const DOMAIN_LABELS: Record<string, string> = {
  ROBOTICS: "Robotics",
  IOT: "IoT",
  HOME_AUTOMATION: "Home automation",
  COMPUTER_VISION: "Computer vision",
  SENSOR_SYSTEMS: "Sensor systems",
  WEARABLES: "Wearables",
};

/** Buckets a list of timestamps into one count per UTC day across the window. */
function bucketByDay(dates: Date[], start: Date, windowDays: number): DayPoint[] {
  const buckets = new Map<string, number>();
  for (let i = 0; i < windowDays; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const date of dates) {
    const key = date.toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Array.from(buckets, ([date, count]) => ({ date, count }));
}

/**
 * All numbers the admin overview shows: lifetime totals plus a daily trend
 * for the last `windowDays` days. Volumes are small (a student project), so
 * the trend buckets rows in JS rather than running date-truncation SQL.
 */
export async function getAdminStats(windowDays = 30): Promise<AdminStats> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (windowDays - 1));

  const [
    users,
    blockedUsers,
    projectsByStatus,
    projectsBySource,
    blueprints,
    verifications,
    bookmarks,
    pendingRequests,
    aiRequests,
    byDomainRaw,
    newUsers,
    newProjects,
    newBlueprints,
    newAiRequests,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { blocked: true } }),
    prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.project.groupBy({ by: ["sourceType"], _count: { _all: true } }),
    prisma.generatedBlueprint.count(),
    prisma.buildVerification.count(),
    prisma.bookmark.count(),
    prisma.componentRequest.count({ where: { status: RequestStatus.PENDING } }),
    prisma.aiRequest.count(),
    prisma.project.groupBy({ by: ["domain"], _count: { _all: true } }),
    prisma.user.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
    prisma.project.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
    prisma.generatedBlueprint.findMany({
      where: { createdAt: { gte: start } },
      select: { createdAt: true },
    }),
    prisma.aiRequest.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
  ]);

  const statusCount = (s: ProjectStatus) =>
    projectsByStatus.find((r) => r.status === s)?._count._all ?? 0;
  const sourceCount = (s: SourceType) =>
    projectsBySource.find((r) => r.sourceType === s)?._count._all ?? 0;
  const projects = projectsByStatus.reduce((sum, r) => sum + r._count._all, 0);

  const mkSeries = (label: string, rows: { createdAt: Date }[]): TrendSeries => {
    const points = bucketByDay(
      rows.map((r) => r.createdAt),
      start,
      windowDays
    );
    return { label, points, total: points.reduce((sum, p) => sum + p.count, 0) };
  };

  const byDomain: DomainSlice[] = byDomainRaw
    .map((r) => ({
      domain: r.domain,
      label: DOMAIN_LABELS[r.domain] ?? r.domain,
      count: r._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totals: {
      users,
      blockedUsers,
      projects,
      approvedProjects: statusCount(ProjectStatus.APPROVED),
      pendingProjects: statusCount(ProjectStatus.PENDING),
      communityProjects: sourceCount(SourceType.COMMUNITY),
      curatedProjects: sourceCount(SourceType.CURATED),
      blueprints,
      verifications,
      bookmarks,
      pendingRequests,
      aiRequests,
    },
    trends: [
      mkSeries("New students", newUsers),
      mkSeries("New projects", newProjects),
      mkSeries("AI blueprints", newBlueprints),
      mkSeries("AI requests", newAiRequests),
    ],
    byDomain,
    windowDays,
  };
}
