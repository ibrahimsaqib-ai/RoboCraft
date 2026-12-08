// Shared by the sign-up form (client) and the server, so it must stay free of
// server-only imports.

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 24;

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;

const RESERVED_USERNAMES = new Set([
  "admin",
  "administrator",
  "api",
  "auth",
  "bookmarks",
  "discover",
  "login",
  "moderator",
  "robocraft",
  "robocraft-curator",
  "settings",
  "signup",
  "submit",
  "support",
]);

/** Returns a human-readable problem with the username, or null if it is valid. */
export function validateUsername(username: string): string | null {
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return `Usernames are ${USERNAME_MIN_LENGTH} to ${USERNAME_MAX_LENGTH} characters.`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "Use lowercase letters, numbers, - or _, starting with a letter or number.";
  }
  if (RESERVED_USERNAMES.has(username)) {
    return "That username is reserved.";
  }
  return null;
}

/** Turns an arbitrary handle (OAuth login, email prefix) into a valid-looking username. */
export function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|-$/g, "");
  return cleaned.slice(0, USERNAME_MAX_LENGTH) || "maker";
}
