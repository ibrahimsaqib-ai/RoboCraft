import { cacheLife } from "next/cache";

export type OAuthProvider = "github" | "google";

const SUPPORTED: OAuthProvider[] = ["github", "google"];

/**
 * Sign-in providers switched on in the Supabase dashboard (Authentication,
 * Sign In / Providers). Supabase answers a disabled provider with an error
 * page, so the login and signup forms only show the buttons listed here.
 * Cached for a few minutes, so a provider switched on in the dashboard shows
 * up without a redeploy.
 */
export async function getEnabledOAuthProviders(): Promise<OAuthProvider[]> {
  "use cache";
  cacheLife("minutes");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    if (!res.ok) return [];
    const data = (await res.json()) as { external?: Record<string, boolean> };
    return SUPPORTED.filter((provider) => data.external?.[provider] === true);
  } catch {
    return [];
  }
}
