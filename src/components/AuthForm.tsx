"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/safe-next";
import { validateUsername } from "@/lib/username";
import type { OAuthProvider } from "@/lib/oauth-providers";
import { resetNavigationHistory } from "@/components/BackButton";

type Mode = "login" | "signup";
type Provider = OAuthProvider;

const PROVIDER_NAMES: Record<Provider, string> = { github: "GitHub", google: "Google" };

const SUPABASE_CONFIGURED = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const CALLBACK_ERRORS: Record<string, string> = {
  // Supabase confirms the email before this exchange runs, so a link opened
  // in another browser or device still confirms the account; it just can't
  // finish signing in there.
  auth_callback_failed:
    "We couldn't sign you in from that link. If you were confirming your email, it's confirmed: sign in below. Otherwise the link may have expired, so try again.",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none disabled:opacity-60";

export function AuthForm({ mode, providers }: { mode: Mode; providers: Provider[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // With no explicit target, route through /post-login so admins land on their
  // dashboard and everyone else continues to Discover.
  const next = safeNextPath(searchParams.get("next"), "/post-login");
  const nextQuery = searchParams.get("next") ? `?next=${encodeURIComponent(next)}` : "";
  const callbackError = CALLBACK_ERRORS[searchParams.get("error") ?? ""] ?? null;

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<Provider | "email" | null>(null);
  const [error, setError] = useState<string | null>(callbackError);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  // Remote availability result, tagged with the username it belongs to so a
  // stale response never shows against newer input.
  const [availability, setAvailability] = useState<{
    username: string;
    available: boolean;
    reason?: string;
  } | null>(null);

  const usernameProblem = username ? validateUsername(username) : null;

  useEffect(() => {
    if (mode !== "signup" || !username || validateUsername(username) !== null) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/username?u=${encodeURIComponent(username)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { available: boolean; reason?: string };
          setAvailability({ username, ...data });
        }
      } catch {
        // Aborted or offline: the submit handler re-checks anyway.
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mode, username]);

  const currentAvailability =
    availability && availability.username === username ? availability : null;

  const redirectTo = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const handleOAuth = async (provider: Provider) => {
    setError(null);
    setBusy(provider);
    try {
      const { error: oauthError } = await createClient().auth.signInWithOAuth({
        provider,
        options: { redirectTo: redirectTo() },
      });
      if (oauthError) {
        setError(oauthError.message);
        setBusy(null);
      }
      // On success the browser navigates away to the provider.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      if (usernameProblem) {
        setError(usernameProblem);
        return;
      }
      if (password.length < 8) {
        setError("Use a password of at least 8 characters.");
        return;
      }
    }

    setBusy("email");
    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (loginError) {
          setError(loginError.message);
          return;
        }
        resetNavigationHistory();
        router.replace(next);
        router.refresh();
        return;
      }

      const check = await fetch(`/api/auth/username?u=${encodeURIComponent(username)}`);
      const checkData = (await check.json()) as { available: boolean; reason?: string };
      if (!checkData.available) {
        setAvailability({ username, ...checkData });
        setError(checkData.reason ?? "That username is not available.");
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: redirectTo(),
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      // With email confirmation on, Supabase hides "already registered" by
      // returning a user with no identities instead of an error.
      if (data.user && data.user.identities?.length === 0) {
        setError("An account with this email already exists. Sign in instead.");
        return;
      }
      if (data.session) {
        resetNavigationHistory();
        router.replace(next);
        router.refresh();
        return;
      }
      setConfirmationSentTo(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  if (confirmationSentTo) {
    return (
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-5 text-center">
        <MailCheck className="mx-auto h-8 w-8 text-brand-600" />
        <p className="mt-2 text-sm font-semibold text-ink">Check your inbox</p>
        <p className="mt-1 text-xs text-slate-600">
          We sent a confirmation link to <strong>{confirmationSentTo}</strong>. Open it
          to activate your account and claim <strong>@{username}</strong>.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Can&apos;t find it? Please check both your inbox and your spam or junk
          folder, as the email can sometimes land there. It may take a minute or
          two to arrive.
        </p>
      </div>
    );
  }

  const disabled = !SUPABASE_CONFIGURED || busy !== null;

  return (
    <div className="flex flex-col gap-5">
      {!SUPABASE_CONFIGURED && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          Accounts aren&apos;t available yet: Supabase isn&apos;t configured for this
          environment. You can still explore every project without an account.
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

      {providers.length > 0 && (
        <>
          <div className="flex flex-col gap-2.5">
            {providers.includes("github") && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleOAuth("github")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === "github" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitHubIcon />}
                {busy === "github" ? "Redirecting to GitHub…" : "Continue with GitHub"}
              </button>
            )}
            {providers.includes("google") && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleOAuth("google")}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                {busy === "google" ? "Redirecting to Google…" : "Continue with Google"}
              </button>
            )}
            {mode === "signup" && (
              <p className="text-center text-[11px] text-slate-500">
                {providers.map((p) => PROVIDER_NAMES[p]).join(" and ")} sign-ups use your account
                handle as your username.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            or with email
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        </>
      )}

      <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3.5" noValidate>
        {mode === "signup" && (
          <div>
            <label htmlFor="username" className="mb-1 block text-xs font-semibold text-slate-700">
              Username
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                @
              </span>
              <input
                id="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={disabled}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
                placeholder="your-handle"
                aria-describedby="username-hint"
                className={`${inputClass} pl-8`}
              />
            </div>
            <p id="username-hint" className="mt-1 min-h-4 text-[11px]">
              {!username ? (
                <span className="text-slate-500">
                  Your portfolio lives at /user/your-handle
                </span>
              ) : usernameProblem ? (
                <span className="text-rose-600">{usernameProblem}</span>
              ) : currentAvailability?.available === false ? (
                <span className="text-rose-600">{currentAvailability.reason}</span>
              ) : currentAvailability?.available ? (
                <span className="inline-flex items-center gap-1 text-brand-700">
                  <CheckCircle2 className="h-3 w-3" />@{username} is available
                </span>
              ) : (
                <span className="text-slate-500">Checking availability…</span>
              )}
            </p>
          </div>
        )}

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

        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
              Password
            </label>
            {mode === "login" && (
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-brand-700 hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={mode === "signup" ? 8 : undefined}
              disabled={disabled}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              disabled={disabled}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 disabled:opacity-60"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={disabled}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy === "email" && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "signup" ? "Create free account" : "Sign in"}
        </button>
      </form>

      <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href={`/login${nextQuery}`} className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to RoboCraft?{" "}
            <Link href={`/signup${nextQuery}`} className="font-semibold text-brand-700 hover:underline">
              Create a free account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
