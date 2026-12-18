"use client";

import { useLayoutEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

function prefersDark(): boolean {
  // Default to light; the device's own theme is ignored. Only an explicit
  // saved choice turns on dark.
  return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
}

export function ThemeToggle() {
  // Re-apply after React's development remount clears the class the inline
  // script set on <html>. A no-op in production.
  useLayoutEffect(() => {
    applyTheme(prefersDark());
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    applyTheme(next);
  }

  // Both icons render and CSS picks one, so the server HTML never disagrees
  // with the client about which theme is on.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark theme"
      title="Switch theme"
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-ink"
    >
      <Moon className="h-4 w-4 dark:hidden" />
      <Sun className="hidden h-4 w-4 dark:block" />
    </button>
  );
}
