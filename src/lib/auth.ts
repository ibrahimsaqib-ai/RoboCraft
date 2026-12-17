import { cache } from "react";
import { io } from "next/cache";
import type { CodeLanguage, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { sanitizeUsername, validateUsername } from "@/lib/username";

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  role: Role;
  githubUrl: string | null;
  defaultCodeLanguage: CodeLanguage | null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/** Admins and moderators review submissions. */
export function isModerator(user: SessionUser | null): user is SessionUser {
  return user?.role === "ADMIN" || user?.role === "MODERATOR";
}

/**
 * The super-admin. One account holds every privilege the moderator has, plus
 * the admin dashboard: analytics, full project management (edit/delete/add)
 * and the review queue. Students are never admins.
 */
export function isAdmin(user: SessionUser | null): user is SessionUser {
  return user?.role === "ADMIN";
}

function toSessionUser(u: SessionUser): SessionUser {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    name: u.name,
    avatarUrl: u.avatarUrl,
    role: u.role,
    githubUrl: u.githubUrl,
    defaultCodeLanguage: u.defaultCodeLanguage,
  };
}

/**
 * Returns the authenticated Prisma User if Supabase & Database are configured
 * and the user has an active session; otherwise returns null. Wrapped in
 * React's cache() so the navbar and the page share one lookup per request.
 * Reads cookies, so callers must render behind a <Suspense> boundary.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (!isSupabaseConfigured() || !process.env.DATABASE_URL) {
    return null;
  }

  // Prefetch prerenders resolve cookies, but the Supabase client checks the
  // stored session's expiry with Date.now() as soon as it is created, which
  // Cache Components forbids while prerendering. io() keeps the lookup out
  // of every prerender; real requests pass straight through. Both awaits sit
  // outside the try so their prerender signals are never swallowed.
  await io();
  const supabase = await createClient();

  try {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser?.email) {
      return null;
    }

    const existing = await prisma.user.findUnique({
      where: { email: authUser.email },
    });

    if (existing) {
      // A blocked account is treated as signed out everywhere: no portfolio,
      // no publishing, verifying or AI. They can still browse as a guest.
      if (existing.blocked) {
        return null;
      }
      return toSessionUser(existing);
    }

    const meta = authUser.user_metadata ?? {};

    // Email sign-ups choose a username up front (stored as `username` in the
    // Supabase user metadata); OAuth sign-ups derive one from their handle.
    const chosen = typeof meta.username === "string" ? meta.username : "";
    const baseHandle =
      chosen && validateUsername(chosen) === null
        ? chosen
        : sanitizeUsername(
            (meta.user_name as string | undefined) ||
              (meta.preferred_username as string | undefined) ||
              authUser.email.split("@")[0] ||
              "maker"
          );

    // Ensure unique username (suffix stays within the 24-char limit)
    let candidate = baseHandle;
    const collision = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (collision) {
      candidate = `${baseHandle.slice(0, 19)}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const githubHandle =
      typeof meta.user_name === "string" ? meta.user_name : null;

    try {
      const created = await prisma.user.create({
        data: {
          email: authUser.email,
          username: candidate,
          name:
            (meta.full_name as string | undefined) ??
            (meta.name as string | undefined) ??
            null,
          avatarUrl: (meta.avatar_url as string | undefined) ?? null,
          githubUrl: githubHandle ? `https://github.com/${githubHandle}` : null,
        },
      });
      return toSessionUser(created);
    } catch (err) {
      // On a first sign-in, parallel requests (navbar + page) can race to
      // create the same row; the loser picks up the one the winner made.
      const raced = await prisma.user.findUnique({ where: { email: authUser.email } });
      if (raced) return toSessionUser(raced);
      throw err;
    }
  } catch (err) {
    console.warn("getCurrentUser failed:", err);
    return null;
  }
});
