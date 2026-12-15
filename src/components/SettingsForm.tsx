"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Monitor, Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY } from "@/lib/theme";

export interface SettingsFormProps {
  name: string;
  username: string;
  githubUrl: string;
  defaultCodeLanguage: string; // "" | "ARDUINO_CPP" | "MICROPYTHON"
}

type ThemeChoice = "light" | "dark" | "system";

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

const THEME_OPTIONS: { id: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "system", label: "System", Icon: Monitor },
];

/** The saved theme choice, read lazily on the client ("system" on the server). */
function readSavedTheme(): ThemeChoice {
  if (typeof window === "undefined") return "system";
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  return saved === "dark" ? "dark" : saved === "light" ? "light" : "system";
}

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-200";

export function SettingsForm({ initial }: { initial: SettingsFormProps }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [githubUrl, setGithubUrl] = useState(initial.githubUrl);
  const [codeLanguage, setCodeLanguage] = useState(initial.defaultCodeLanguage);
  const [theme, setTheme] = useState<ThemeChoice>(readSavedTheme);

  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  function chooseTheme(choice: ThemeChoice) {
    setTheme(choice);
    if (choice === "system") {
      localStorage.removeItem(THEME_STORAGE_KEY);
      applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, choice);
      applyTheme(choice === "dark");
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username: username.trim().toLowerCase(),
          githubUrl,
          defaultCodeLanguage: codeLanguage || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setError(data?.error ?? "Couldn't save your changes. Try again.");
        setStatus("idle");
        return;
      }
      setStatus("saved");
      router.refresh();
      setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setError("Couldn't save your changes. Try again.");
      setStatus("idle");
    }
  }

  const saving = status === "saving";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          This is what shows on your public portfolio.
        </p>
        <div className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-slate-800">Display name</span>
            <input
              className={inputClass}
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-slate-800">Username</span>
            <div className="flex items-center rounded-xl border border-slate-300 bg-white pl-3.5 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200">
              <span className="text-sm text-slate-400">@</span>
              <input
                className="w-full bg-transparent px-1 py-2.5 text-sm text-slate-900 outline-none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <span className="text-xs text-slate-500">
              Your portfolio lives at /user/{username.trim().toLowerCase() || "username"}.
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-slate-800">GitHub profile</span>
            <input
              className={inputClass}
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/you"
              inputMode="url"
            />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Preferences</h2>
        <p className="mt-1 text-sm text-slate-600">
          How RoboCraft looks and what code language it shows you first.
        </p>
        <div className="mt-5 flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-slate-800">Default code language</span>
            <select
              className={inputClass}
              value={codeLanguage}
              onChange={(e) => setCodeLanguage(e.target.value)}
            >
              <option value="">No preference</option>
              <option value="ARDUINO_CPP">Arduino C++</option>
              <option value="MICROPYTHON">MicroPython</option>
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-slate-800">Theme</span>
            <div className="flex flex-wrap gap-2">
              {THEME_OPTIONS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => chooseTheme(id)}
                  aria-pressed={theme === id}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                    theme === id
                      ? "border-ink bg-ink text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              Saved in this browser. Other preferences are saved to your account.
            </span>
          </div>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving..." : "Save changes"}
        </button>
        {status === "saved" && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
            <Check className="h-4 w-4" />
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
