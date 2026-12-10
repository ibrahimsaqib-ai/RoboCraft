// Shared by the root layout (server) and ThemeToggle (client).

export const THEME_STORAGE_KEY = "theme";

/**
 * Runs in <head> before the first paint: uses the saved choice if there is
 * one, otherwise the system setting, and sets the "dark" class on <html>.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
