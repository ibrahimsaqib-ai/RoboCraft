"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Package,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import type { CatalogComponent, ComponentTrayKey } from "@/lib/matching";
import type { TrayGroup } from "@/lib/catalog-service";

export interface StarterKitOption {
  id: string;
  slug: string;
  name: string;
  description: string;
  componentIds: string[];
  componentSlugs: string[];
}

interface InventoryBuilderProps {
  trays: TrayGroup[];
  allComponents: CatalogComponent[];
  kits: StarterKitOption[];
  selectedIds: string[];
  includeBasicPassives: boolean;
  onToggleComponent: (id: string) => void;
  onAddMultipleComponents: (ids: string[]) => void;
  onClearAll: () => void;
  onToggleBasicPassives: () => void;
}

export function InventoryBuilder({
  trays,
  allComponents,
  kits,
  selectedIds,
  includeBasicPassives,
  onToggleComponent,
  onAddMultipleComponents,
  onClearAll,
  onToggleBasicPassives,
}: InventoryBuilderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTray, setActiveTray] = useState<ComponentTrayKey>("MCU");
  const [showKits, setShowKits] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const componentById = useMemo(
    () => new Map(allComponents.map((c) => [c.id, c])),
    [allComponents]
  );

  const autocompleteMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return allComponents
      .filter((comp) => {
        if (comp.name.toLowerCase().includes(q)) return true;
        return comp.aliases.some((alias) => alias.toLowerCase().includes(q));
      })
      .slice(0, 8);
  }, [searchTerm, allComponents]);

  const currentTray = useMemo(
    () => trays.find((t) => t.key === activeTray) ?? trays[0],
    [trays, activeTray]
  );

  const handleSelectAutocomplete = (comp: CatalogComponent) => {
    if (!selectedSet.has(comp.id)) {
      onToggleComponent(comp.id);
    }
    setSearchTerm("");
  };

  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Your Workbench</h2>
          <p className="text-xs text-slate-500">
            Select parts you own to unlock buildable projects
          </p>
        </div>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Autocomplete Input */}
      <div className="relative">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search parts (e.g. ESP32, HC-SR04, Servo)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {autocompleteMatches.length > 0 && (
          <ul className="absolute z-20 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
            {autocompleteMatches.map((comp) => {
              const isSelected = selectedSet.has(comp.id);
              return (
                <li key={comp.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectAutocomplete(comp)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-emerald-50"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{comp.name}</div>
                      {comp.aliases.length > 0 && (
                        <div className="text-xs text-slate-400">
                          aka {comp.aliases.slice(0, 3).join(", ")}
                        </div>
                      )}
                    </div>
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        <Check className="h-3 w-3" />
                        Added
                      </span>
                    ) : (
                      <Plus className="h-4 w-4 text-emerald-600" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Selected Chips */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5">
          {selectedIds.map((id) => {
            const comp = componentById.get(id);
            if (!comp) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggleComponent(id)}
                className="group inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                title="Click to remove"
              >
                <span>{comp.name}</span>
                <X className="h-3 w-3 opacity-60 group-hover:opacity-100" />
              </button>
            );
          })}
        </div>
      )}

      {/* 1-Click Starter Kit Presets */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setShowKits((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-slate-700"
        >
          <span className="inline-flex items-center gap-2">
            <Package className="h-4 w-4 text-emerald-600" />
            Load Starter Kit Preset
          </span>
          {showKits ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showKits && (
          <div className="flex flex-col gap-1.5 border-t border-slate-200 p-2.5">
            {kits.map((kit) => (
              <button
                key={kit.id}
                type="button"
                onClick={() => {
                  onAddMultipleComponents(kit.componentIds);
                  setShowKits(false);
                }}
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                  <span>{kit.name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                    +{kit.componentIds.length} parts
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                  {kit.description}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Basic Passives Toggle */}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition-colors hover:bg-slate-100/70">
        <input
          type="checkbox"
          checked={includeBasicPassives}
          onChange={onToggleBasicPassives}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        <div className="text-xs">
          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Wrench className="h-3.5 w-3.5 text-slate-500" />I have basic passives
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Auto-include breadboard, jumper wires, resistors, LEDs, and buttons.
          </p>
        </div>
      </label>

      {/* 6-Tray Component Drawer */}
      <div className="border-t border-slate-100 pt-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Browse by Category Tray
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {trays.map((tray) => {
            const isActive = tray.key === currentTray?.key;
            const selectedInTray = tray.components.filter((c) =>
              selectedSet.has(c.id)
            ).length;
            return (
              <button
                key={tray.key}
                type="button"
                onClick={() => setActiveTray(tray.key)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="truncate">{tray.label.split("&")[0].trim()}</span>
                {selectedInTray > 0 && (
                  <span className="ml-1 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {selectedInTray}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {currentTray && (
          <div className="mt-3">
            <div className="mb-2 text-xs font-medium text-slate-500">
              {currentTray.label} ({currentTray.components.length})
            </div>
            <div className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {currentTray.components.map((comp) => {
                const isSelected = selectedSet.has(comp.id);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => onToggleComponent(comp.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-600 text-white shadow-xs"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {isSelected ? (
                      <Check className="h-3 w-3 shrink-0" />
                    ) : (
                      <Plus className="h-3 w-3 shrink-0 text-slate-400" />
                    )}
                    <span>{comp.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
