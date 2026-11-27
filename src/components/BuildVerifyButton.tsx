"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

interface BuildVerifyButtonProps {
  initialCount: number;
}

export function BuildVerifyButton({ initialCount }: BuildVerifyButtonProps) {
  const [count] = useState(initialCount);
  const [notice, setNotice] = useState<string | null>(null);

  const handleClick = () => {
    setNotice(
      "Sign in with GitHub or Google (Phase 5) to record your verified build."
    );
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
      >
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>I Built This</span>
        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs text-emerald-700 shadow-2xs">
          {count}
        </span>
      </button>
      {notice && (
        <p className="text-right text-xs text-slate-500">{notice}</p>
      )}
    </div>
  );
}
