import { ProjectStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  categoryToTray,
  scoreAndRankProjects,
  type CatalogComponent,
  type ComponentTrayKey,
  type MatchableProject,
  type MatchedProjectResult,
  type MatchFilters,
} from "@/lib/matching";
import { SEED_COMPONENTS } from "../../prisma/seed-data/components";
import { SEED_KITS } from "../../prisma/seed-data/kits";
import { SEED_PROJECTS } from "../../prisma/seed-data/projects";

export type DataSourceMode = "database" | "seed-fallback";

export interface TrayGroup {
  key: ComponentTrayKey;
  label: string;
  components: CatalogComponent[];
}

export const TRAY_LABELS: Record<ComponentTrayKey, string> = {
  MCU: "Microcontrollers & Processing Boards",
  SENSOR: "Sensors",
  ACTUATOR: "Motors & Actuators",
  DRIVER_POWER: "Drivers & Power Management",
  DISPLAY: "Displays & Modules",
  MISC: "Passive & Miscellaneous",
};

const TRAY_ORDER: ComponentTrayKey[] = [
  "MCU",
  "SENSOR",
  "ACTUATOR",
  "DRIVER_POWER",
  "DISPLAY",
  "MISC",
];

function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getFallbackComponents(): CatalogComponent[] {
  return SEED_COMPONENTS.map((c) => ({
    id: c.slug,
    slug: c.slug,
    name: c.name,
    category: c.category,
    aliases: c.aliases,
    equivalentGroup: c.equivalentGroup ?? null,
    isCommonPassive: c.isCommonPassive ?? false,
  }));
}

function getFallbackProjects(): MatchableProject[] {
  const compBySlug = new Map(getFallbackComponents().map((c) => [c.slug, c]));

  return SEED_PROJECTS.map((p) => ({
    id: p.slug,
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    coverImageUrl: null,
    difficulty: p.difficulty,
    buildTime: p.buildTime,
    domain: p.domain,
    sourceType: p.sourceType,
    sourceSite: p.sourceSite ?? null,
    externalUrl: p.externalUrl ?? null,
    tags: p.tags,
    buildVerificationsCount: 0,
    bom: p.bom.map((b) => {
      const comp = compBySlug.get(b.componentSlug)!;
      return {
        componentId: comp.id,
        componentSlug: comp.slug,
        componentName: comp.name,
        category: comp.category,
        quantity: b.quantity ?? 1,
        isOptional: b.isOptional ?? false,
        notes: b.notes ?? null,
        equivalentGroup: comp.equivalentGroup,
        isCommonPassive: comp.isCommonPassive,
      };
    }),
  }));
}

export function groupComponentsByTray(components: CatalogComponent[]): TrayGroup[] {
  const buckets = new Map<ComponentTrayKey, CatalogComponent[]>(
    TRAY_ORDER.map((key) => [key, []])
  );

  for (const comp of components) {
    const tray = categoryToTray(comp.category);
    buckets.get(tray)!.push(comp);
  }

  return TRAY_ORDER.map((key) => ({
    key,
    label: TRAY_LABELS[key],
    components: buckets.get(key)!,
  }));
}

export async function getComponentsCatalog(): Promise<{
  dataSource: DataSourceMode;
  components: CatalogComponent[];
  trays: TrayGroup[];
}> {
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.component.findMany({
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
      const components: CatalogComponent[] = rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        category: r.category,
        aliases: r.aliases,
        equivalentGroup: r.equivalentGroup,
        isCommonPassive: r.isCommonPassive,
      }));
      return {
        dataSource: "database",
        components,
        trays: groupComponentsByTray(components),
      };
    } catch (err) {
      console.warn("Falling back to seed components catalog:", err);
    }
  }

  const components = getFallbackComponents();
  return {
    dataSource: "seed-fallback",
    components,
    trays: groupComponentsByTray(components),
  };
}

export async function getStarterKits() {
  if (isDatabaseConfigured()) {
    try {
      const kits = await prisma.starterKit.findMany({
        include: {
          items: {
            include: {
              component: {
                select: { id: true, slug: true, name: true },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      });

      return {
        dataSource: "database" as DataSourceMode,
        kits: kits.map((k) => ({
          id: k.id,
          slug: k.slug,
          name: k.name,
          description: k.description,
          componentIds: k.items.map((i) => i.component.id),
          componentSlugs: k.items.map((i) => i.component.slug),
        })),
      };
    } catch (err) {
      console.warn("Falling back to seed starter kits:", err);
    }
  }

  return {
    dataSource: "seed-fallback" as DataSourceMode,
    kits: SEED_KITS.map((k) => ({
      id: k.slug,
      slug: k.slug,
      name: k.name,
      description: k.description,
      componentIds: k.componentSlugs,
      componentSlugs: k.componentSlugs,
    })),
  };
}

export async function matchProjects(
  ownedComponentIds: string[],
  filters: MatchFilters
): Promise<{
  dataSource: DataSourceMode;
  total: number;
  readyCount: number;
  almostThereCount: number;
  results: MatchedProjectResult[];
}> {
  if (isDatabaseConfigured()) {
    try {
      const [allDbComponents, dbProjects] = await Promise.all([
        prisma.component.findMany(),
        prisma.project.findMany({
          where: { status: ProjectStatus.APPROVED },
          include: {
            components: {
              include: {
                component: true,
              },
            },
            _count: {
              select: { verifications: true },
            },
          },
        }),
      ]);

      const catalog: CatalogComponent[] = allDbComponents.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        category: c.category,
        aliases: c.aliases,
        equivalentGroup: c.equivalentGroup,
        isCommonPassive: c.isCommonPassive,
      }));

      const matchable: MatchableProject[] = dbProjects.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        coverImageUrl: p.coverImageUrl,
        difficulty: p.difficulty,
        buildTime: p.buildTime,
        domain: p.domain,
        sourceType: p.sourceType,
        sourceSite: p.sourceSite,
        externalUrl: p.externalUrl,
        tags: p.tags,
        buildVerificationsCount: p._count.verifications,
        bom: p.components.map((pc) => ({
          componentId: pc.componentId,
          componentSlug: pc.component.slug,
          componentName: pc.component.name,
          category: pc.component.category,
          quantity: pc.quantity,
          isOptional: pc.isOptional,
          notes: pc.notes,
          equivalentGroup: pc.component.equivalentGroup,
          isCommonPassive: pc.component.isCommonPassive,
        })),
      }));

      const results = scoreAndRankProjects(
        matchable,
        ownedComponentIds,
        catalog,
        filters
      );

      return {
        dataSource: "database",
        total: results.length,
        readyCount: results.filter((r) => r.matchTier === "READY").length,
        almostThereCount: results.filter((r) => r.matchTier === "ALMOST_THERE").length,
        results,
      };
    } catch (err) {
      console.warn("Falling back to seed projects for matching:", err);
    }
  }

  const catalog = getFallbackComponents();
  const matchable = getFallbackProjects();
  const results = scoreAndRankProjects(matchable, ownedComponentIds, catalog, filters);

  return {
    dataSource: "seed-fallback",
    total: results.length,
    readyCount: results.filter((r) => r.matchTier === "READY").length,
    almostThereCount: results.filter((r) => r.matchTier === "ALMOST_THERE").length,
    results,
  };
}

export async function getProjectBySlug(slug: string) {
  if (isDatabaseConfigured()) {
    try {
      const project = await prisma.project.findUnique({
        where: { slug },
        include: {
          author: {
            select: {
              username: true,
              name: true,
              avatarUrl: true,
              githubUrl: true,
            },
          },
          components: {
            include: {
              component: true,
            },
            orderBy: [{ isOptional: "asc" }, { component: { name: "asc" } }],
          },
          _count: {
            select: { verifications: true },
          },
        },
      });

      if (!project || project.status !== ProjectStatus.APPROVED) {
        return { dataSource: "database" as DataSourceMode, project: null };
      }

      return {
        dataSource: "database" as DataSourceMode,
        project: {
          id: project.id,
          slug: project.slug,
          title: project.title,
          summary: project.summary,
          coverImageUrl: project.coverImageUrl,
          difficulty: project.difficulty,
          buildTime: project.buildTime,
          domain: project.domain,
          sourceType: project.sourceType,
          sourceSite: project.sourceSite,
          externalUrl: project.externalUrl,
          markdownGuide: project.markdownGuide,
          pinoutTable: project.pinoutTable,
          schematicUrl: project.schematicUrl,
          githubUrl: project.githubUrl,
          youtubeUrl: project.youtubeUrl,
          cadUrl: project.cadUrl,
          tags: project.tags,
          createdAt: project.createdAt,
          author: project.author,
          buildVerificationsCount: project._count.verifications,
          bom: project.components.map((pc) => ({
            componentId: pc.componentId,
            componentSlug: pc.component.slug,
            componentName: pc.component.name,
            category: pc.component.category,
            quantity: pc.quantity,
            isOptional: pc.isOptional,
            notes: pc.notes,
            equivalentGroup: pc.component.equivalentGroup,
            isCommonPassive: pc.component.isCommonPassive,
          })),
        },
      };
    } catch (err) {
      console.warn("Falling back to seed project detail:", err);
    }
  }

  const seed = SEED_PROJECTS.find((p) => p.slug === slug);
  if (!seed) {
    return { dataSource: "seed-fallback" as DataSourceMode, project: null };
  }

  const compBySlug = new Map(getFallbackComponents().map((c) => [c.slug, c]));

  return {
    dataSource: "seed-fallback" as DataSourceMode,
    project: {
      id: seed.slug,
      slug: seed.slug,
      title: seed.title,
      summary: seed.summary,
      coverImageUrl: null,
      difficulty: seed.difficulty,
      buildTime: seed.buildTime,
      domain: seed.domain,
      sourceType: seed.sourceType,
      sourceSite: seed.sourceSite ?? null,
      externalUrl: seed.externalUrl ?? null,
      markdownGuide: seed.markdownGuide ?? null,
      pinoutTable: seed.pinoutTable ?? null,
      schematicUrl: null,
      githubUrl: seed.githubUrl ?? null,
      youtubeUrl: seed.youtubeUrl ?? null,
      cadUrl: null,
      tags: seed.tags,
      createdAt: "2026-11-24T00:00:00.000Z",
      author: {
        username: "robocraft-curator",
        name: "RoboCraft Curators",
        avatarUrl: null,
        githubUrl: "https://github.com/ibrahimsaqib-ai/RoboCraft",
      },
      buildVerificationsCount: 0,
      bom: seed.bom.map((b) => {
        const comp = compBySlug.get(b.componentSlug)!;
        return {
          componentId: comp.id,
          componentSlug: comp.slug,
          componentName: comp.name,
          category: comp.category,
          quantity: b.quantity ?? 1,
          isOptional: b.isOptional ?? false,
          notes: b.notes ?? null,
          equivalentGroup: comp.equivalentGroup,
          isCommonPassive: comp.isCommonPassive,
        };
      }),
    },
  };
}
