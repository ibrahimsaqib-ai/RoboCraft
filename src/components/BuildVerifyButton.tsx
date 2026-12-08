"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface BuildVerifyButtonProps {
  slug: string;
  initialCount: number;
  initialVerified: boolean;
}

export function BuildVerifyButton({
  slug,
  initialCount,
  initialVerified,
}: BuildVerifyButtonProps) {
  const [count, setCount] = useState(initialCount);
  const [verified, setVerified] = useState(initialVerified);
  const [loading, setLoading] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    setNeedsLogin(false);
    try {
      const res = await fetch(`/api/projects/${slug}/verify`, {
        method: "POST",
      });
      if (res.status === 401) {
        setNeedsLogin(true);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { verified: boolean; count: number };
        setVerified(data.verified);
        setCount(data.count);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={loading}
        onClick={handleClick}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
          verified
            ? "border-emerald-600 bg-emerald-600 text-white"
            : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
        }`}
      >
        <ShieldCheck
          className={`h-4 w-4 ${verified ? "text-white" : "text-emerald-600"}`}
        />
        <span>{verified ? "Verified Build" : "I Built This"}</span>
        <span
          className={`rounded-md px-2 py-0.5 font-mono text-xs shadow-2xs ${
            verified
              ? "bg-emerald-700 text-white"
              : "bg-white text-emerald-700"
          }`}
        >
          {count}
        </span>
      </button>
      {needsLogin && (
        <p className="text-right text-xs text-slate-600">
          <Link
            href={`/login?next=${encodeURIComponent(`/projects/${slug}`)}`}
            className="font-semibold text-brand-700 underline"
          >
            Sign in
          </Link>{" "}
          or{" "}
          <Link
            href={`/signup?next=${encodeURIComponent(`/projects/${slug}`)}`}
            className="font-semibold text-brand-700 underline"
          >
            create a free account
          </Link>{" "}
          to record your build.
        </p>
      )}
    </div>
  );
}
