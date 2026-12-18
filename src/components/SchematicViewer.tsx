"use client";

import { useState, type PointerEvent } from "react";
import { FileText, Maximize2, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

interface SchematicViewerProps {
  schematicUrl: string | null;
  projectTitle: string;
}

export function SchematicViewer({
  schematicUrl,
  projectTitle,
}: SchematicViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  if (!schematicUrl) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
        <FileText className="h-9 w-9 text-slate-300" />
        <p className="mt-2 text-sm font-medium text-slate-700">
          No schematic file attached yet
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Refer to the pinout wiring table below for exact microcontroller connections.
        </p>
      </div>
    );
  }

  const isPdf = schematicUrl.toLowerCase().endsWith(".pdf");

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="text-xs font-semibold text-slate-700">
          Wiring Schematic {isPdf ? "(PDF)" : "(Pan & Zoom)"}
        </span>
        <div className="flex items-center gap-1.5">
          {!isPdf && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Zoom out"
                title="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[3.2rem] text-center font-mono text-xs text-slate-600">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Zoom in"
                title="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Reset view"
                title="Reset view"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </>
          )}
          <a
            href={schematicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Open Full
          </a>
        </div>
      </div>

      {isPdf ? (
        <iframe
          src={schematicUrl}
          title={`${projectTitle} schematic PDF`}
          className="h-[340px] w-full bg-slate-100 sm:h-[460px]"
        />
      ) : (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative flex h-[280px] w-full touch-none select-none items-center justify-center overflow-hidden bg-slate-100 sm:h-[380px] lg:h-[420px] ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={schematicUrl}
            alt={`${projectTitle} wiring schematic`}
            draggable={false}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
              transition: dragging ? "none" : "transform 120ms ease-out",
            }}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
