import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Reads the session to pick a destination, so it can't be prerendered into the
// static shell. Opt out of instant-navigation validation and block per request
// (Cache Components). See Next's authentication-with-cache-components guide.
export const instant = false;

/**
 * Where a sign-in with no explicit `next` lands. Admins go straight to their
 * dashboard; everyone else continues to Discover, exactly as before.
 */
export default async function PostLoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") {
    redirect("/admin");
  }
  redirect("/discover");
}
