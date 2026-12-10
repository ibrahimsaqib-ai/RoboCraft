"use client";

import { useMemo, useState } from "react";
import { Check, Package, Plus, Search, X } from "lucide-react";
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

const SHORT_TRAY_LABELS: Record<ComponentTrayKey, string> = {
  MCU: "MCUs",
  SENSOR: "Sensors",
  ACTUATOR: "Actuators",
  DRIVER_POWER: "Drivers & Power",
  DISPLAY: "Displays",
  MISC: "Passives",
};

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
      .slice(0, 7);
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
    <aside className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Your Parts</h2>
          <p className="text-xs text-slate-500">
            {selectedIds.length === 0
              ? "Add parts you own to match projects"
              : `${selectedIds.length} part${selectedIds.length === 1 ? "" : "s"} selected`}
          </p>
        </div>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-slate-500 transition-colors hover:text-rose-600"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Autocomplete Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search parts (ESP32, HC-SR04, Servo)..."
          className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {autocompleteMatches.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
            {autocompleteMatches.map((comp) => {
              const isSelected = selectedSet.has(comp.id);
              return (
                <li key={comp.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectAutocomplete(comp)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-slate-100"
                  >
                    <span className="truncate font-medium text-slate-800">
                      {comp.name}
                    </span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 shrink-0 text-slate-400" />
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
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
          {selectedIds.map((id) => {
            const comp = componentById.get(id);
            if (!comp) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggleComponent(id)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 dark:bg-brand-600 text-xs font-medium text-white transition-colors hover:bg-rose-600"
                title="Remove"
              >
                <span>{comp.name}</span>
                <X className="h-3 w-3 opacity-75" />
              </button>
            );
          })}
        </div>
      )}

      {/* Quick Starter Kit Select + Basic Passives Toggle */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
        <div>
          <label
            htmlFor="kit-select"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600"
          >
            <Package className="h-3.5 w-3.5 text-slate-400" />
            Quick-load a starter kit
          </label>
          <select
            id="kit-select"
            value=""
            onChange={(e) => {
              const kit = kits.find((k) => k.id === e.target.value);
              if (kit) onAddMultipleComponents(kit.componentIds);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="" disabled>
              Choose a kit preset...
            </option>
            {kits.map((kit) => (
              <option key={kit.id} value={kit.id}>
                {kit.name} (+{kit.componentIds.length} parts)
              </option>
            ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs transition-colors hover:bg-slate-50">
          <span className="font-medium text-slate-700">
            Include basic passives
            <span className="block text-[11px] font-normal text-slate-400">
              Breadboard, wires, resistors, LEDs
            </span>
          </span>
          <input
            type="checkbox"
            checked={includeBasicPassives}
            onChange={onToggleBasicPassives}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
        </label>
      </div>

      {/* Category Browser */}
      <div className="border-t border-slate-100 pt-4">
        <div className="mb-2.5 flex flex-wrap gap-1">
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
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white dark:bg-brand-600"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                {SHORT_TRAY_LABELS[tray.key]}
                {selectedInTray > 0 ? ` (${selectedInTray})` : ""}
              </button>
            );
          })}
        </div>

        {currentTray && (
          <div className="flex max-h-60 flex-col divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {currentTray.components.map((comp) => {
              const isSelected = selectedSet.has(comp.id);
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onToggleComponent(comp.id)}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? "bg-emerald-50/80 font-medium text-emerald-900"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{comp.name}</span>
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Plus className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
