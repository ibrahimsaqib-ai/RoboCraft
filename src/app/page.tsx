import { Navbar } from "@/components/Navbar";
import { DiscoveryWorkspace } from "@/components/DiscoveryWorkspace";
import {
  getComponentsCatalog,
  getStarterKits,
  matchProjects,
} from "@/lib/catalog-service";

export default async function HomePage() {
  const [catalog, kitsData, initialMatch] = await Promise.all([
    getComponentsCatalog(),
    getStarterKits(),
    matchProjects([], {}),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main>
        <DiscoveryWorkspace
          trays={catalog.trays}
          allComponents={catalog.components}
          kits={kitsData.kits}
          initialResults={initialMatch.results}
        />
      </main>
    </div>
  );
}
