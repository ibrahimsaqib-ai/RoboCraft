/** Pages only signed-out visitors see; signed-in users are sent past them. */
export const VISITOR_ONLY_PATHS = new Set(["/", "/login", "/signup"]);

/** Where a signed-in user lands instead of the landing page. */
export const SIGNED_IN_HOME = "/discover";

/**
 * Quick client-side check for a Supabase session cookie (sb-<ref>-auth-token,
 * possibly split into .0, .1 chunks). The server still decides access; this
 * only steers navigation away from visitor pages.
 */
export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => /^sb-[^=]+-auth-token(\.\d+)?=./.test(part.trim()));
}
