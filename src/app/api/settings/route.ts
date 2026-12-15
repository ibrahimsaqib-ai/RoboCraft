import { NextRequest, NextResponse } from "next/server";
import { CodeLanguage, Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateUsername } from "@/lib/username";

const NAME_MAX_LENGTH = 80;
const CODE_LANGUAGES = Object.values(CodeLanguage) as string[];

/** Validates an optional GitHub profile URL. Empty clears it. */
function parseGithubUrl(value: unknown): { url: string | null } | { error: string } {
  if (value === null || value === undefined || value === "") return { url: null };
  if (typeof value !== "string") return { error: "GitHub URL must be text." };
  const trimmed = value.trim();
  if (!trimmed) return { url: null };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { error: "Enter a valid GitHub profile URL." };
  }
  if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "github.com") {
    return { error: "Enter a GitHub profile URL, e.g. https://github.com/you." };
  }
  return { url: parsed.toString() };
}

/**
 * PATCH /api/settings — the signed-in user edits their profile (name,
 * username, GitHub URL) and preferences (default code language). Each field
 * is optional; only the ones sent are changed.
 */
export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to change your settings." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const data: Prisma.UserUpdateInput = {};

  if ("name" in body) {
    const name = body.name;
    if (name !== null && typeof name !== "string") {
      return NextResponse.json({ error: "Name must be text." }, { status: 400 });
    }
    const trimmed = (name ?? "").trim();
    if (trimmed.length > NAME_MAX_LENGTH) {
      return NextResponse.json(
        { error: `Keep your name under ${NAME_MAX_LENGTH} characters.` },
        { status: 400 }
      );
    }
    data.name = trimmed || null;
  }

  if ("username" in body) {
    const raw = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const problem = validateUsername(raw);
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 });
    }
    if (raw !== user.username) {
      const taken = await prisma.user.findUnique({ where: { username: raw }, select: { id: true } });
      if (taken) {
        return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
      }
    }
    data.username = raw;
  }

  if ("githubUrl" in body) {
    const result = parseGithubUrl(body.githubUrl);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    data.githubUrl = result.url;
  }

  if ("defaultCodeLanguage" in body) {
    const lang = body.defaultCodeLanguage;
    if (lang !== null && (typeof lang !== "string" || !CODE_LANGUAGES.includes(lang))) {
      return NextResponse.json({ error: "Unknown code language." }, { status: 400 });
    }
    data.defaultCodeLanguage = (lang as CodeLanguage | null) ?? null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { name: true, username: true, githubUrl: true, defaultCodeLanguage: true },
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }
    throw err;
  }
}
