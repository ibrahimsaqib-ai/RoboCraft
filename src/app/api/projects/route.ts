import { NextRequest, NextResponse } from "next/server";
import {
  BuildTime,
  CodeLanguage,
  Difficulty,
  LogicLevel,
  ProjectDomain,
  ProjectStatus,
  SourceType,
} from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";

interface SubmitBomItem {
  componentId: string;
  quantity?: number;
  isOptional?: boolean;
  notes?: string;
}

interface SubmitPinoutRow {
  module: string;
  pin: string;
  targetPin: string;
  notes?: string;
}

const MAX_CODE_LENGTH = 20_000;

function optionalText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function textList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim().slice(0, maxLength))
    .slice(0, maxItems);
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to publish a project." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const markdownGuide =
    typeof body.markdownGuide === "string" ? body.markdownGuide.trim() : "";

  if (title.length < 4) {
    return NextResponse.json(
      { error: "Title must be at least 4 characters." },
      { status: 400 }
    );
  }
  if (summary.length < 15) {
    return NextResponse.json(
      { error: "Summary must be at least 15 characters." },
      { status: 400 }
    );
  }
  if (markdownGuide.length < 20) {
    return NextResponse.json(
      { error: "Build guide (Markdown) must be at least 20 characters." },
      { status: 400 }
    );
  }

  const difficulty = body.difficulty as Difficulty;
  const buildTime = body.buildTime as BuildTime;
  const domain = body.domain as ProjectDomain;

  if (!Object.values(Difficulty).includes(difficulty)) {
    return NextResponse.json({ error: "Invalid difficulty." }, { status: 400 });
  }
  if (!Object.values(BuildTime).includes(buildTime)) {
    return NextResponse.json({ error: "Invalid buildTime." }, { status: 400 });
  }
  if (!Object.values(ProjectDomain).includes(domain)) {
    return NextResponse.json({ error: "Invalid domain." }, { status: 400 });
  }

  const logicLevel =
    body.logicLevel === undefined || body.logicLevel === null || body.logicLevel === ""
      ? null
      : (body.logicLevel as LogicLevel);
  if (logicLevel && !Object.values(LogicLevel).includes(logicLevel)) {
    return NextResponse.json({ error: "Invalid logicLevel." }, { status: 400 });
  }

  const codeSnippet =
    typeof body.codeSnippet === "string" && body.codeSnippet.trim()
      ? body.codeSnippet.replace(/\r\n/g, "\n").trimEnd()
      : null;
  if (codeSnippet && codeSnippet.length > MAX_CODE_LENGTH) {
    return NextResponse.json(
      { error: `Code must be ${MAX_CODE_LENGTH.toLocaleString()} characters or fewer.` },
      { status: 400 }
    );
  }
  const codeLanguage = codeSnippet
    ? ((body.codeLanguage as CodeLanguage) ?? CodeLanguage.ARDUINO_CPP)
    : null;
  if (codeLanguage && !Object.values(CodeLanguage).includes(codeLanguage)) {
    return NextResponse.json({ error: "Invalid codeLanguage." }, { status: 400 });
  }

  const bom = Array.isArray(body.bom) ? (body.bom as SubmitBomItem[]) : [];
  if (bom.length === 0 || !bom.some((b) => !b.isOptional)) {
    return NextResponse.json(
      { error: "Include at least one required component in the BOM." },
      { status: 400 }
    );
  }

  const baseSlug = slugify(title, 60, "project");
  const existing = await prisma.project.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = existing
    ? `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`
    : baseSlug;

  const pinoutTable = Array.isArray(body.pinoutTable)
    ? (body.pinoutTable as SubmitPinoutRow[]).filter(
        (r) => r.module?.trim() && r.pin?.trim() && r.targetPin?.trim()
      )
    : [];

  const tags = Array.isArray(body.tags)
    ? (body.tags as unknown[])
        .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        .map((t) => t.trim().toLowerCase())
        .slice(0, 10)
    : [];

  const created = await prisma.project.create({
    data: {
      title,
      slug,
      summary,
      difficulty,
      buildTime,
      domain,
      sourceType: SourceType.COMMUNITY,
      status: ProjectStatus.PENDING,
      markdownGuide,
      pinoutTable: pinoutTable.length > 0 ? (pinoutTable as object) : undefined,
      schematicUrl:
        typeof body.schematicUrl === "string" && body.schematicUrl.trim()
          ? body.schematicUrl.trim()
          : null,
      githubUrl:
        typeof body.githubUrl === "string" && body.githubUrl.trim()
          ? body.githubUrl.trim()
          : null,
      youtubeUrl:
        typeof body.youtubeUrl === "string" && body.youtubeUrl.trim()
          ? body.youtubeUrl.trim()
          : null,
      cadUrl:
        typeof body.cadUrl === "string" && body.cadUrl.trim()
          ? body.cadUrl.trim()
          : null,
      tags,
      inputVoltage: optionalText(body.inputVoltage, 80),
      logicLevel,
      powerSource: optionalText(body.powerSource, 160),
      safetyWarnings: textList(body.safetyWarnings, 10, 300),
      codeSnippet,
      codeLanguage,
      requiredLibraries: codeSnippet ? textList(body.requiredLibraries, 15, 80) : [],
      authorId: user.id,
      components: {
        create: bom.map((item) => ({
          componentId: item.componentId,
          quantity: Math.max(1, Math.min(99, Number(item.quantity) || 1)),
          isOptional: Boolean(item.isOptional),
          notes: item.notes?.trim() || null,
        })),
      },
    },
    select: { id: true, slug: true, status: true },
  });

  return NextResponse.json({ project: created }, { status: 201 });
}
