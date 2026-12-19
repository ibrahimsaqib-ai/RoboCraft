"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const SUPABASE_CONFIGURED = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none disabled:opacity-60";

/**
 * Asks Supabase to email a password-reset link. The link lands on
 * /auth/callback, which exchanges the code for a session and forwards to
 * /reset-password where the new password is set.
 */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        "/reset-password"
      )}`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (resetError) {
        setError(resetError.message);
        return;
      }
      // Supabase returns success even for unknown emails (no account
      // enumeration), so the message stays neutral.
      setSentTo(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-5 text-center">
          <MailCheck className="mx-auto h-8 w-8 text-brand-600" />
          <p className="mt-2 text-sm font-semibold text-ink">Check your inbox</p>
          <p className="mt-1 text-xs text-slate-600">
            If an account exists for <strong>{sentTo}</strong>, a password-reset link is on its
            way. Open it on this device to set a new password.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Can&apos;t find it? Please check both your inbox and your spam or junk
            folder, as the email can sometimes land there.
          </p>
        </div>
        <p className="text-center text-xs text-slate-600">
          Didn&apos;t get it?{" "}
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="font-semibold text-brand-700 hover:underline"
          >
            Try again
          </button>
        </p>
      </div>
    );
  }

  const disabled = !SUPABASE_CONFIGURED || busy;

  return (
    <div className="flex flex-col gap-5">
      {!SUPABASE_CONFIGURED && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          Accounts aren&apos;t available yet: Supabase isn&apos;t configured for this environment.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            disabled={disabled}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={disabled}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Send reset link
        </button>
      </form>

      <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
