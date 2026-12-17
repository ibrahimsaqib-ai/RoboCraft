import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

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
