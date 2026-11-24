"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import type { CatalogComponent, MatchedProjectResult } from "@/lib/matching";
import type { TrayGroup } from "@/lib/catalog-service";
import { InventoryBuilder, type StarterKitOption } from "@/components/InventoryBuilder";
import { ProjectCard } from "@/components/ProjectCard";

const STORAGE_KEY = "robocraft_inventory_v1";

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

  // Hydrate from URL query params or localStorage on mount
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const urlParts = params.get("parts");
      const urlPassives = params.get("passives");
      const validIds = new Set(allComponents.map((c) => c.id));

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

  // Persist to localStorage + URL & fetch live matches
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              SuperCook for Hardware & Robotics
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Build with the parts already on your desk.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              Pick your microcontrollers, sensors, and actuators below—or load a starter
              kit in one click—to instantly see 100% buildable projects.
            </p>
          </div>
          <div className="flex shrink-0 gap-3 text-center">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="text-2xl font-bold text-emerald-400">
                {allComponents.length}
              </div>
              <div className="text-[11px] text-slate-300">Canonical Parts</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="text-2xl font-bold text-white">{results.length}</div>
              <div className="text-[11px] text-slate-300">Matched Projects</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Inventory Builder */}
        <div className="lg:col-span-4 xl:col-span-4">
          <div className="lg:sticky lg:top-20">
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

        {/* Right Column: Filters & Results */}
        <div className="flex flex-col gap-5 lg:col-span-8 xl:col-span-8">
          {/* Contextual Filter Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                Filter Projects
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
              <div className="relative sm:col-span-2 xl:col-span-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Keyword..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                aria-label="Filter by difficulty"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Difficulties</option>
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>

              <select
                value={buildTime}
                onChange={(e) => setBuildTime(e.target.value)}
                aria-label="Filter by build time"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Timeframes</option>
                <option value="WEEKEND">Weekend (1–2 days)</option>
                <option value="WEEKS">1–2 Weeks</option>
                <option value="SEMESTER">Semester / Capstone</option>
              </select>

              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                aria-label="Filter by domain"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Domains</option>
                <option value="ROBOTICS">Robotics</option>
                <option value="IOT">IoT & Sensor Networks</option>
                <option value="HOME_AUTOMATION">Home Automation</option>
                <option value="COMPUTER_VISION">Computer Vision</option>
                <option value="SENSOR_SYSTEMS">Sensor Systems</option>
                <option value="WEARABLES">Wearables</option>
              </select>

              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value)}
                aria-label="Filter by source type"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Sources</option>
                <option value="COMMUNITY">Community Originals</option>
                <option value="CURATED">Curated Web Guides</option>
              </select>
            </div>
          </div>

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Recalculating project matches...
            </div>
          )}

          {/* Empty Results State */}
          {!isLoading && results.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Cpu className="mx-auto h-10 w-10 text-slate-300" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No matching projects found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing some filters or adding a microcontroller (like Arduino Uno or
                ESP32) to your workbench.
              </p>
            </div>
          )}

          {/* Tier 1: Ready to Build (100% Match) */}
          {readyProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Ready to Build ({readyProjects.length})
                </h2>
                <span className="text-xs text-slate-500">100% of required parts owned</span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {readyProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Tier 2: Almost There (Partial Match) */}
          {almostProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Almost There ({almostProjects.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Ranked by fewest missing parts
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {almostProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Browse Mode (0 parts selected) */}
          {browseProjects.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Explore Starter Catalog ({browseProjects.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Select parts on the left to rank by what you own
                </span>
              </div>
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
