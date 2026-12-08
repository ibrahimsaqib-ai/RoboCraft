/**
 * Validates a post-login redirect target. Only same-site paths are allowed:
 * "//evil.com" and "/\evil.com" are protocol-relative URLs in browsers, so
 * they are rejected along with anything that isn't a path.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/discover"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  return raw;
}
