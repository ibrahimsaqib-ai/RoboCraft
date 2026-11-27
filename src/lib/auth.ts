import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  role: Role;
  githubUrl: string | null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 24) || "maker";
}

/**
 * Returns the authenticated Prisma User if Supabase & Database are configured
 * and the user has an active session; otherwise returns null.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured() || !process.env.DATABASE_URL) {
    return null;
  }

  try {
    const supabase = await createClient();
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
      return {
        id: existing.id,
        email: existing.email,
        username: existing.username,
        name: existing.name,
        avatarUrl: existing.avatarUrl,
        role: existing.role,
        githubUrl: existing.githubUrl,
      };
    }

    const meta = authUser.user_metadata ?? {};
    const baseHandle = sanitizeUsername(
      (meta.user_name as string | undefined) ||
        (meta.preferred_username as string | undefined) ||
        authUser.email.split("@")[0] ||
        "maker"
    );

    // Ensure unique username
    let candidate = baseHandle;
    const collision = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (collision) {
      candidate = `${baseHandle}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const githubHandle =
      typeof meta.user_name === "string" ? meta.user_name : null;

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

    return {
      id: created.id,
      email: created.email,
      username: created.username,
      name: created.name,
      avatarUrl: created.avatarUrl,
      role: created.role,
      githubUrl: created.githubUrl,
    };
  } catch (err) {
    console.warn("getCurrentUser failed:", err);
    return null;
  }
}
