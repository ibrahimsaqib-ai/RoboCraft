import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { DiscoveryWorkspace } from "@/components/DiscoveryWorkspace";
import {
  getComponentsCatalog,
  getStarterKits,
  matchProjects,
} from "@/lib/catalog-service";

export const metadata: Metadata = {
  title: "Discover projects",
  description:
    "Select the electronic components you own and instantly find robotics and embedded projects you can build.",
};

export default function DiscoverPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main>
        {/* Catalog data comes from the database at request time, so it streams
            in behind this boundary instead of blocking the static shell. */}
        <Suspense fallback={<WorkbenchSkeleton />}>
          <DiscoverContent />
        </Suspense>
      </main>
    </div>
  );
}

async function DiscoverContent() {
  const [catalog, kitsData, initialMatch] = await Promise.all([
    getComponentsCatalog(),
    getStarterKits(),
    matchProjects([], {}),
  ]);

  return (
    <DiscoveryWorkspace
      trays={catalog.trays}
      allComponents={catalog.components}
      kits={kitsData.kits}
      initialResults={initialMatch.results}
    />
  );
}

function WorkbenchSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <div className="mb-8 border-b border-slate-200 pb-6">
        <div className="h-8 w-80 max-w-full animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="h-[32rem] animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-4" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
