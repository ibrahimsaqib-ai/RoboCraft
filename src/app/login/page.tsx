"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Cpu, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);

  const handleOAuth = async (provider: "github" | "google") => {
    setError(null);
    setLoadingProvider(provider);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setLoadingProvider(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Supabase environment variables are not configured yet."
      );
      setLoadingProvider(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Cpu className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-slate-900">RoboCraft</span>
        </div>

        <h1 className="text-xl font-bold text-slate-900">
          Sign in to publish & verify builds
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Searching and matching projects is always 100% free without an account. Sign
          in to publish projects, bookmark builds, or verify completed projects.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={loadingProvider !== null}
            onClick={() => handleOAuth("github")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {loadingProvider === "github"
              ? "Redirecting to GitHub..."
              : "Continue with GitHub"}
          </button>

          <button
            type="button"
            disabled={loadingProvider !== null}
            onClick={() => handleOAuth("google")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            {loadingProvider === "google"
              ? "Redirecting to Google..."
              : "Continue with Google"}
          </button>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Discovery Workbench
          </Link>
        </div>
      </div>
    </div>
  );
}
