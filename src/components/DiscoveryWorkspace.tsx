"use client";

import { useEffect, useRef, useState } from "react";
import { Cpu, Loader2, RotateCcw, Search } from "lucide-react";
import type { CatalogComponent, MatchedProjectResult } from "@/lib/matching";
import type { TrayGroup } from "@/lib/catalog-service";
import { GenerateProjectCard } from "@/components/GenerateProjectCard";
import { InventoryBuilder, type StarterKitOption } from "@/components/InventoryBuilder";
import { ProjectCard } from "@/components/ProjectCard";

const STORAGE_KEY = "robocraft_inventory_v1";

const DOMAIN_VALUES = new Set([
  "ROBOTICS",
  "IOT",
  "HOME_AUTOMATION",
  "COMPUTER_VISION",
  "SENSOR_SYSTEMS",
  "WEARABLES",
]);

interface DiscoveryWorkspaceProps {
  trays: TrayGroup[];
  allComponents: CatalogComponent[];
  kits: StarterKitOption[];
  initialResults: MatchedProjectResult[];
}

export function DiscoveryWorkspace({
  trays,
  allComponents,
  kits,
  initialResults,
}: DiscoveryWorkspaceProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [includeBasicPassives, setIncludeBasicPassives] = useState(false);

  const [difficulty, setDifficulty] = useState("");
  const [buildTime, setBuildTime] = useState("");
  const [domain, setDomain] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [keyword, setKeyword] = useState("");

  const [results, setResults] = useState<MatchedProjectResult[]>(initialResults);
  const [isLoading, setIsLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const urlParts = params.get("parts");
      const urlPassives = params.get("passives");
      const urlDomain = params.get("domain")?.toUpperCase();
      const validIds = new Set(allComponents.map((c) => c.id));

      if (urlDomain && DOMAIN_VALUES.has(urlDomain)) {
        setDomain(urlDomain);
      }

      if (urlParts !== null) {
        const parsed = urlParts
          .split(",")
          .map((s) => s.trim())
          .filter((id) => validIds.has(id));
        setSelectedIds(Array.from(new Set(parsed)));
        if (urlPassives === "1") setIncludeBasicPassives(true);
      } else {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as {
              ids?: string[];
              passives?: boolean;
            };
            if (Array.isArray(parsed.ids)) {
              setSelectedIds(parsed.ids.filter((id) => validIds.has(id)));
            }
            if (typeof parsed.passives === "boolean") {
              setIncludeBasicPassives(parsed.passives);
            }
          }
        } catch {
          // Ignore malformed localStorage
        }
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, [allComponents]);

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ids: selectedIds, passives: includeBasicPassives })
      );
    } catch {
      // Ignore storage quota issues
    }

    const url = new URL(window.location.href);
    if (selectedIds.length > 0) {
      url.searchParams.set("parts", selectedIds.join(","));
    } else {
      url.searchParams.delete("parts");
    }
    if (includeBasicPassives) {
      url.searchParams.set("passives", "1");
    } else {
      url.searchParams.delete("passives");
    }
    if (domain) {
      url.searchParams.set("domain", domain);
    } else {
      url.searchParams.delete("domain");
    }
    window.history.replaceState({}, "", url.toString());

    const apiParams = new URLSearchParams();
    if (selectedIds.length > 0) {
      apiParams.set("componentIds", selectedIds.join(","));
    }
    if (includeBasicPassives) {
      apiParams.set("includeBasicPassives", "true");
    }
    if (difficulty) apiParams.set("difficulty", difficulty);
    if (buildTime) apiParams.set("buildTime", buildTime);
    if (domain) apiParams.set("domain", domain);
    if (sourceType) apiParams.set("sourceType", sourceType);
    if (keyword.trim()) apiParams.set("q", keyword.trim());

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/projects/match?${apiParams.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            results: MatchedProjectResult[];
          };
          setResults(data.results);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to fetch matches:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    hydrated,
    selectedIds,
    includeBasicPassives,
    difficulty,
    buildTime,
    domain,
    sourceType,
    keyword,
  ]);

  const handleToggleComponent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddMultiple = (ids: string[]) => {
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleResetFilters = () => {
    setDifficulty("");
    setBuildTime("");
    setDomain("");
    setSourceType("");
    setKeyword("");
  };

  const hasActiveFilters = Boolean(
    difficulty || buildTime || domain || sourceType || keyword.trim()
  );

  const readyProjects = results.filter((r) => r.matchTier === "READY");
  const almostProjects = results.filter((r) => r.matchTier === "ALMOST_THERE");
  const browseProjects = results.filter((r) => r.matchTier === "BROWSE");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Clean Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Discover buildable hardware projects
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select the components on your desk to find projects you can build right now.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-500">
          {results.length} {results.length === 1 ? "project" : "projects"} shown
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Sidebar: Inventory Builder */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
            <InventoryBuilder
              trays={trays}
              allComponents={allComponents}
              kits={kits}
              selectedIds={selectedIds}
              includeBasicPassives={includeBasicPassives}
              onToggleComponent={handleToggleComponent}
              onAddMultipleComponents={handleAddMultiple}
              onClearAll={() => {
                setSelectedIds([]);
                setIncludeBasicPassives(false);
              }}
              onToggleBasicPassives={() => setIncludeBasicPassives((v) => !v)}
            />
          </div>
        </div>

        {/* Right Column: Toolbar + Results */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Sleek Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-auto sm:min-w-[180px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search projects..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
              className="min-w-0 grow basis-[calc(50%-0.25rem)] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-slate-400 focus:outline-none sm:grow-0 sm:basis-auto"
            >
              <option value="">Difficulty</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <select
              value={buildTime}
              onChange={(e) => setBuildTime(e.target.value)}
              aria-label="Filter by build time"
              className="min-w-0 grow basis-[calc(50%-0.25rem)] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-slate-400 focus:outline-none sm:grow-0 sm:basis-auto"
            >
              <option value="">Timeframe</option>
              <option value="WEEKEND">Weekend</option>
              <option value="WEEKS">1–2 Weeks</option>
              <option value="SEMESTER">Semester</option>
            </select>

            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              aria-label="Filter by domain"
              className="min-w-0 grow basis-[calc(50%-0.25rem)] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-slate-400 focus:outline-none sm:grow-0 sm:basis-auto"
            >
              <option value="">Domain</option>
              <option value="ROBOTICS">Robotics</option>
              <option value="IOT">IoT</option>
              <option value="HOME_AUTOMATION">Home Automation</option>
              <option value="COMPUTER_VISION">Computer Vision</option>
              <option value="SENSOR_SYSTEMS">Sensor Systems</option>
              <option value="WEARABLES">Wearables</option>
            </select>

            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              aria-label="Filter by source type"
              className="min-w-0 grow basis-[calc(50%-0.25rem)] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-slate-400 focus:outline-none sm:grow-0 sm:basis-auto"
            >
              <option value="">Source</option>
              <option value="COMMUNITY">Community</option>
              <option value="CURATED">Curated</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          {hydrated && selectedIds.length > 0 && (
            <GenerateProjectCard
              componentIds={selectedIds}
              filters={{ difficulty, buildTime, domain }}
              prominent={!isLoading && readyProjects.length === 0}
            />
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Updating matches...
            </div>
          )}

          {!isLoading && results.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Cpu className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                No matching projects
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing filters or adding a microcontroller to your workbench.
              </p>
            </div>
          )}

          {readyProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
                  Ready to Build ({readyProjects.length})
                </h2>
                <span className="text-xs text-slate-400">100% parts owned</span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {readyProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {almostProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
                  Almost There ({almostProjects.length})
                </h2>
                <span className="text-xs text-slate-400">Fewest missing parts</span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {almostProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {browseProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {browseProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
