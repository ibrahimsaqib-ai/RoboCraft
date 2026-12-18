"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Repeat, XCircle } from "lucide-react";
import type { ProjectBomEntry } from "@/lib/matching";

const STORAGE_KEY = "robocraft_inventory_v1";

interface ProjectBomTableProps {
  bom: ProjectBomEntry[];
  allComponentsEquivalentGroups: Record<string, string | null>;
  passiveComponentIds: string[];
}

export function ProjectBomTable({
  bom,
  allComponentsEquivalentGroups,
  passiveComponentIds,
}: ProjectBomTableProps) {
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [hasInventory, setHasInventory] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const parsed = JSON.parse(saved) as {
          ids?: string[];
          passives?: boolean;
        };
        const ids = new Set<string>(Array.isArray(parsed.ids) ? parsed.ids : []);
        if (parsed.passives) {
          for (const pid of passiveComponentIds) {
            ids.add(pid);
          }
        }
        if (ids.size > 0) {
          setOwnedIds(ids);
          setHasInventory(true);
        }
      } catch {
        // Ignore malformed localStorage
      }
    });
    return () => {
      cancelled = true;
    };
  }, [passiveComponentIds]);

  const ownedGroups = new Set<string>();
  for (const id of ownedIds) {
    const grp = allComponentsEquivalentGroups[id];
    if (grp) ownedGroups.add(grp);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-col gap-1 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-bold text-slate-900">
          Bill of Materials ({bom.length} items)
        </h2>
        {hasInventory ? (
          <span className="text-xs text-emerald-700">
            Comparing against your saved workbench
          </span>
        ) : (
          <span className="text-xs text-slate-500">
            Select parts on the Discover page to highlight owned items
          </span>
        )}
      </div>

      {bom.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          No parts have been listed for this project yet.
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Component</th>
              <th className="px-4 py-2.5">Qty</th>
              <th className="px-4 py-2.5">Requirement</th>
              <th className="px-4 py-2.5">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bom.map((item) => {
              const directOwned = ownedIds.has(item.componentId);
              const subOwned =
                !directOwned &&
                Boolean(item.equivalentGroup && ownedGroups.has(item.equivalentGroup));

              return (
                <tr key={item.componentId} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3">
                    {!hasInventory ? (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Circle className="h-3.5 w-3.5" />
                        —
                      </span>
                    ) : directOwned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Owned
                      </span>
                    ) : subOwned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
                        <Repeat className="h-3.5 w-3.5" />
                        Substitute
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        Missing
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {item.componentName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                    ×{item.quantity}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">
                    {item.isOptional ? (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                        Optional
                      </span>
                    ) : (
                      <span className="rounded bg-slate-900 px-2 py-0.5 text-white dark:bg-brand-600">
                        Required
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {item.notes ?? "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
