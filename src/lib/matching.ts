import type {
  BuildTime,
  ComponentCategory,
  Difficulty,
  ProjectDomain,
  SourceType,
} from "@prisma/client";

export type ComponentTrayKey =
  | "MCU"
  | "SENSOR"
  | "ACTUATOR"
  | "DRIVER_POWER"
  | "DISPLAY"
  | "MISC";

export interface CatalogComponent {
  id: string;
  slug: string;
  name: string;
  category: ComponentCategory;
  aliases: string[];
  equivalentGroup: string | null;
  isCommonPassive: boolean;
}

export interface ProjectBomEntry {
  componentId: string;
  componentSlug: string;
  componentName: string;
  category: ComponentCategory;
  quantity: number;
  isOptional: boolean;
  notes: string | null;
  equivalentGroup: string | null;
  isCommonPassive: boolean;
}

export interface MatchableProject {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string | null;
  difficulty: Difficulty;
  buildTime: BuildTime;
  domain: ProjectDomain;
  sourceType: SourceType;
  sourceSite: string | null;
  externalUrl: string | null;
  tags: string[];
  buildVerificationsCount: number;
  bom: ProjectBomEntry[];
}

export interface MatchFilters {
  difficulty?: Difficulty;
  buildTime?: BuildTime;
  domain?: ProjectDomain;
  sourceType?: SourceType;
  q?: string;
  includeBasicPassives?: boolean;
}

export interface SubstituteMatch {
  required: ProjectBomEntry;
  ownedSubstitute: Pick<CatalogComponent, "id" | "slug" | "name">;
}

export type MatchTier = "READY" | "ALMOST_THERE" | "BROWSE";

export interface MatchedProjectResult {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImageUrl: string | null;
  difficulty: Difficulty;
  buildTime: BuildTime;
  domain: ProjectDomain;
  sourceType: SourceType;
  sourceSite: string | null;
  externalUrl: string | null;
  tags: string[];
  buildVerificationsCount: number;
  matchedCount: number;
  totalRequired: number;
  missingCount: number;
  matchPercentage: number;
  matchTier: MatchTier;
  hasSubstituteMatch: boolean;
  hasMultiQuantityRequired: boolean;
  matchedComponents: ProjectBomEntry[];
  substituteMatches: SubstituteMatch[];
  missingComponents: ProjectBomEntry[];
  optionalComponents: ProjectBomEntry[];
}

export function categoryToTray(category: ComponentCategory): ComponentTrayKey {
  if (category === "DRIVER" || category === "POWER") {
    return "DRIVER_POWER";
  }
  return category;
}

function matchesFilters(project: MatchableProject, filters: MatchFilters): boolean {
  if (filters.difficulty && project.difficulty !== filters.difficulty) {
    return false;
  }
  if (filters.buildTime && project.buildTime !== filters.buildTime) {
    return false;
  }
  if (filters.domain && project.domain !== filters.domain) {
    return false;
  }
  if (filters.sourceType && project.sourceType !== filters.sourceType) {
    return false;
  }
  if (filters.q) {
    const query = filters.q.trim().toLowerCase();
    if (query.length > 0) {
      const haystack = [
        project.title,
        project.summary,
        ...project.tags,
        ...project.bom.map((b) => b.componentName),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Scores and ranks projects against a user's selected component inventory.
 * - Expands inventory via `equivalentGroup` for compatible substitutes.
 * - Optionally treats `isCommonPassive` components as owned.
 * - Excludes `isOptional` items from required counts and match penalties.
 * - Handles 0-required-component edge cases safely (never sorts NaN/null first).
 */
export function scoreAndRankProjects(
  projects: MatchableProject[],
  ownedComponentIds: string[],
  allComponents: CatalogComponent[],
  filters: MatchFilters = {}
): MatchedProjectResult[] {
  const componentById = new Map<string, CatalogComponent>(
    allComponents.map((c) => [c.id, c])
  );

  const effectiveOwnedIds = new Set<string>(ownedComponentIds);
  if (filters.includeBasicPassives) {
    for (const comp of allComponents) {
      if (comp.isCommonPassive) {
        effectiveOwnedIds.add(comp.id);
      }
    }
  }

  const ownedByGroup = new Map<string, CatalogComponent>();
  for (const id of effectiveOwnedIds) {
    const comp = componentById.get(id);
    if (comp?.equivalentGroup && !ownedByGroup.has(comp.equivalentGroup)) {
      ownedByGroup.set(comp.equivalentGroup, comp);
    }
  }

  const browseMode = effectiveOwnedIds.size === 0;
  const results: MatchedProjectResult[] = [];

  for (const project of projects) {
    if (!matchesFilters(project, filters)) {
      continue;
    }

    const required = project.bom.filter((item) => !item.isOptional);
    const optionalComponents = project.bom.filter((item) => item.isOptional);
    const totalRequired = required.length;

    const matchedComponents: ProjectBomEntry[] = [];
    const substituteMatches: SubstituteMatch[] = [];
    const missingComponents: ProjectBomEntry[] = [];

    for (const item of required) {
      if (effectiveOwnedIds.has(item.componentId)) {
        matchedComponents.push(item);
      } else if (
        item.equivalentGroup &&
        ownedByGroup.has(item.equivalentGroup)
      ) {
        const sub = ownedByGroup.get(item.equivalentGroup)!;
        substituteMatches.push({
          required: item,
          ownedSubstitute: {
            id: sub.id,
            slug: sub.slug,
            name: sub.name,
          },
        });
      } else {
        missingComponents.push(item);
      }
    }

    const matchedCount = matchedComponents.length + substituteMatches.length;

    if (!browseMode && matchedCount === 0) {
      continue;
    }

    const missingCount = totalRequired - matchedCount;
    const matchPercentage =
      totalRequired > 0
        ? Math.round((matchedCount / totalRequired) * 10000) / 100
        : 0;

    const matchTier: MatchTier = browseMode
      ? "BROWSE"
      : totalRequired > 0 && missingCount === 0
        ? "READY"
        : "ALMOST_THERE";

    const hasMultiQuantityRequired = required.some((item) => item.quantity > 1);

    results.push({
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
      tags: project.tags,
      buildVerificationsCount: project.buildVerificationsCount,
      matchedCount,
      totalRequired,
      missingCount,
      matchPercentage,
      matchTier,
      hasSubstituteMatch: substituteMatches.length > 0,
      hasMultiQuantityRequired,
      matchedComponents,
      substituteMatches,
      missingComponents,
      optionalComponents,
    });
  }

  results.sort((a, b) => {
    if (!browseMode) {
      if (b.matchPercentage !== a.matchPercentage) {
        return b.matchPercentage - a.matchPercentage;
      }
      if (a.missingCount !== b.missingCount) {
        return a.missingCount - b.missingCount;
      }
    }
    if (b.buildVerificationsCount !== a.buildVerificationsCount) {
      return b.buildVerificationsCount - a.buildVerificationsCount;
    }
    return a.title.localeCompare(b.title);
  });

  return results;
}
