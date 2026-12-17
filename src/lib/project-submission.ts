// Validation shared by a first submission (POST /api/projects) and a
// resubmission after review (PUT /api/my-projects/[id]).

import {
  BuildTime,
  CodeLanguage,
  Difficulty,
  LogicLevel,
  ProjectDomain,
  SourceType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

const MAX_CODE_LENGTH = 20_000;
const MAX_GUIDE_LENGTH = 40_000;
const MAX_BOM_ITEMS = 60;
const MAX_PINOUT_ROWS = 80;

export interface SubmissionBomItem {
  componentId: string;
  quantity: number;
  isOptional: boolean;
  notes: string | null;
}

/** Every editable column of a community project, validated. */
export interface ProjectSubmission {
  fields: {
    title: string;
    summary: string;
    difficulty: Difficulty;
    buildTime: BuildTime;
    domain: ProjectDomain;
    markdownGuide: string;
    pinoutTable: Prisma.InputJsonValue | undefined;
    schematicUrl: string | null;
    githubUrl: string | null;
    youtubeUrl: string | null;
    cadUrl: string | null;
    tags: string[];
    inputVoltage: string | null;
    logicLevel: LogicLevel | null;
    powerSource: string | null;
    safetyWarnings: string[];
    codeSnippet: string | null;
    codeLanguage: CodeLanguage | null;
    requiredLibraries: string[];
  };
  bom: SubmissionBomItem[];
}

export function parseProjectSubmission(
  body: Record<string, unknown>
): { submission: ProjectSubmission } | { error: string } {
  const title = text(body.title);
  const summary = text(body.summary);
  const markdownGuide = text(body.markdownGuide);

  if (title.length < 4 || title.length > 120) {
    return { error: "Title must be between 4 and 120 characters." };
  }
  if (summary.length < 15 || summary.length > 600) {
    return { error: "Summary must be between 15 and 600 characters." };
  }
  if (markdownGuide.length < 20) {
    return { error: "Build guide (Markdown) must be at least 20 characters." };
  }
  if (markdownGuide.length > MAX_GUIDE_LENGTH) {
    return { error: `Build guide must be ${MAX_GUIDE_LENGTH.toLocaleString("en-US")} characters or fewer.` };
  }

  const difficulty = body.difficulty as Difficulty;
  const buildTime = body.buildTime as BuildTime;
  const domain = body.domain as ProjectDomain;
  if (!Object.values(Difficulty).includes(difficulty)) return { error: "Invalid difficulty." };
  if (!Object.values(BuildTime).includes(buildTime)) return { error: "Invalid build time." };
  if (!Object.values(ProjectDomain).includes(domain)) return { error: "Invalid domain." };

  const logicLevel =
    body.logicLevel === undefined || body.logicLevel === null || body.logicLevel === ""
      ? null
      : (body.logicLevel as LogicLevel);
  if (logicLevel && !Object.values(LogicLevel).includes(logicLevel)) {
    return { error: "Invalid logic level." };
  }

  const codeSnippet =
    typeof body.codeSnippet === "string" && body.codeSnippet.trim()
      ? body.codeSnippet.replace(/\r\n/g, "\n").trimEnd()
      : null;
  if (codeSnippet && codeSnippet.length > MAX_CODE_LENGTH) {
    return { error: `Code must be ${MAX_CODE_LENGTH.toLocaleString("en-US")} characters or fewer.` };
  }
  const codeLanguage = codeSnippet
    ? ((body.codeLanguage as CodeLanguage) ?? CodeLanguage.ARDUINO_CPP)
    : null;
  if (codeLanguage && !Object.values(CodeLanguage).includes(codeLanguage)) {
    return { error: "Invalid code language." };
  }

  const links: Record<"schematicUrl" | "githubUrl" | "youtubeUrl" | "cadUrl", string | null> = {
    schematicUrl: null,
    githubUrl: null,
    youtubeUrl: null,
    cadUrl: null,
  };
  for (const key of Object.keys(links) as Array<keyof typeof links>) {
    const result = webUrl(body[key]);
    if (result === false) {
      return { error: "Links must be full web addresses starting with https:// or http://." };
    }
    links[key] = result;
  }

  const bomResult = parseBom(body.bom);
  if ("error" in bomResult) return bomResult;

  const pinoutTable = Array.isArray(body.pinoutTable)
    ? body.pinoutTable
        .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
        .map((r) => ({
          module: text(r.module).slice(0, 80),
          pin: text(r.pin).slice(0, 60),
          targetPin: text(r.targetPin).slice(0, 60),
          notes: text(r.notes).slice(0, 200),
        }))
        .filter((r) => r.module && r.pin && r.targetPin)
        .slice(0, MAX_PINOUT_ROWS)
    : [];

  return {
    submission: {
      fields: {
        title,
        summary,
        difficulty,
        buildTime,
        domain,
        markdownGuide,
        pinoutTable: pinoutTable.length > 0 ? pinoutTable : undefined,
        ...links,
        tags: textList(body.tags, 10, 40).map((t) => t.toLowerCase()),
        inputVoltage: optionalText(body.inputVoltage, 80),
        logicLevel,
        powerSource: optionalText(body.powerSource, 160),
        safetyWarnings: textList(body.safetyWarnings, 10, 300),
        codeSnippet,
        codeLanguage,
        requiredLibraries: codeSnippet ? textList(body.requiredLibraries, 15, 80) : [],
      },
      bom: bomResult.bom,
    },
  };
}

/**
 * Every editable column of a project as the admin dashboard sets it. Admins
 * publish both CURATED projects (an external guide link, no native guide or
 * BOM needed) and COMMUNITY projects (the full native payload), so the native
 * fields that are mandatory for a student submission are optional here and the
 * BOM may be empty. The route decides the status (admin publishes go live).
 */
export interface AdminProjectInput {
  fields: {
    title: string;
    summary: string;
    difficulty: Difficulty;
    buildTime: BuildTime;
    domain: ProjectDomain;
    sourceType: SourceType;
    sourceSite: string | null;
    externalUrl: string | null;
    coverImageUrl: string | null;
    markdownGuide: string | null;
    pinoutTable: Prisma.InputJsonValue | undefined;
    schematicUrl: string | null;
    githubUrl: string | null;
    youtubeUrl: string | null;
    cadUrl: string | null;
    tags: string[];
    inputVoltage: string | null;
    logicLevel: LogicLevel | null;
    powerSource: string | null;
    safetyWarnings: string[];
    codeSnippet: string | null;
    codeLanguage: CodeLanguage | null;
    requiredLibraries: string[];
  };
  bom: SubmissionBomItem[];
}

export function parseAdminProject(
  body: Record<string, unknown>
): { project: AdminProjectInput } | { error: string } {
  const title = text(body.title);
  const summary = text(body.summary);

  if (title.length < 4 || title.length > 120) {
    return { error: "Title must be between 4 and 120 characters." };
  }
  if (summary.length < 15 || summary.length > 600) {
    return { error: "Summary must be between 15 and 600 characters." };
  }

  const sourceType = body.sourceType as SourceType;
  if (!Object.values(SourceType).includes(sourceType)) {
    return { error: "Choose whether this is a curated or community project." };
  }

  const difficulty = body.difficulty as Difficulty;
  const buildTime = body.buildTime as BuildTime;
  const domain = body.domain as ProjectDomain;
  if (!Object.values(Difficulty).includes(difficulty)) return { error: "Invalid difficulty." };
  if (!Object.values(BuildTime).includes(buildTime)) return { error: "Invalid build time." };
  if (!Object.values(ProjectDomain).includes(domain)) return { error: "Invalid domain." };

  // Guide: required (and bounded) for native projects, optional for curated.
  const guideRaw = text(body.markdownGuide);
  if (sourceType === SourceType.COMMUNITY && guideRaw.length < 20) {
    return { error: "A community project needs a build guide of at least 20 characters." };
  }
  if (guideRaw.length > MAX_GUIDE_LENGTH) {
    return { error: `Build guide must be ${MAX_GUIDE_LENGTH.toLocaleString("en-US")} characters or fewer.` };
  }
  const markdownGuide = guideRaw ? guideRaw : null;

  const logicLevel =
    body.logicLevel === undefined || body.logicLevel === null || body.logicLevel === ""
      ? null
      : (body.logicLevel as LogicLevel);
  if (logicLevel && !Object.values(LogicLevel).includes(logicLevel)) {
    return { error: "Invalid logic level." };
  }

  const codeSnippet =
    typeof body.codeSnippet === "string" && body.codeSnippet.trim()
      ? body.codeSnippet.replace(/\r\n/g, "\n").trimEnd()
      : null;
  if (codeSnippet && codeSnippet.length > MAX_CODE_LENGTH) {
    return { error: `Code must be ${MAX_CODE_LENGTH.toLocaleString("en-US")} characters or fewer.` };
  }
  const codeLanguage = codeSnippet
    ? ((body.codeLanguage as CodeLanguage) ?? CodeLanguage.ARDUINO_CPP)
    : null;
  if (codeLanguage && !Object.values(CodeLanguage).includes(codeLanguage)) {
    return { error: "Invalid code language." };
  }

  const links: Record<
    "schematicUrl" | "githubUrl" | "youtubeUrl" | "cadUrl" | "externalUrl" | "coverImageUrl",
    string | null
  > = {
    schematicUrl: null,
    githubUrl: null,
    youtubeUrl: null,
    cadUrl: null,
    externalUrl: null,
    coverImageUrl: null,
  };
  for (const key of Object.keys(links) as Array<keyof typeof links>) {
    const result = webUrl(body[key]);
    if (result === false) {
      return { error: "Links must be full web addresses starting with https:// or http://." };
    }
    links[key] = result;
  }

  if (sourceType === SourceType.CURATED && !links.externalUrl) {
    return { error: "A curated project needs an external guide URL." };
  }

  // The BOM is optional for admin projects and never forced to carry a
  // required part, so a curated link can stand on its own.
  const bom = parseBomLenient(body.bom);
  if (bom.length > MAX_BOM_ITEMS) {
    return { error: `A BOM can list at most ${MAX_BOM_ITEMS} components.` };
  }

  const pinoutTable = parsePinoutTable(body.pinoutTable);

  return {
    project: {
      fields: {
        title,
        summary,
        difficulty,
        buildTime,
        domain,
        sourceType,
        sourceSite: optionalText(body.sourceSite, 120),
        externalUrl: links.externalUrl,
        coverImageUrl: links.coverImageUrl,
        markdownGuide,
        pinoutTable: pinoutTable.length > 0 ? pinoutTable : undefined,
        schematicUrl: links.schematicUrl,
        githubUrl: links.githubUrl,
        youtubeUrl: links.youtubeUrl,
        cadUrl: links.cadUrl,
        tags: textList(body.tags, 10, 40).map((t) => t.toLowerCase()),
        inputVoltage: optionalText(body.inputVoltage, 80),
        logicLevel,
        powerSource: optionalText(body.powerSource, 160),
        safetyWarnings: textList(body.safetyWarnings, 10, 300),
        codeSnippet,
        codeLanguage,
        requiredLibraries: codeSnippet ? textList(body.requiredLibraries, 15, 80) : [],
      },
      bom,
    },
  };
}

function parsePinoutTable(value: unknown) {
  return Array.isArray(value)
    ? value
        .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
        .map((r) => ({
          module: text(r.module).slice(0, 80),
          pin: text(r.pin).slice(0, 60),
          targetPin: text(r.targetPin).slice(0, 60),
          notes: text(r.notes).slice(0, 200),
        }))
        .filter((r) => r.module && r.pin && r.targetPin)
        .slice(0, MAX_PINOUT_ROWS)
    : [];
}

/** Like parseBom but tolerates an empty BOM and no required part. */
function parseBomLenient(value: unknown): SubmissionBomItem[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const bom: SubmissionBomItem[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { componentId, quantity, isOptional, notes } = item as Record<string, unknown>;
    if (typeof componentId !== "string" || !componentId || seen.has(componentId)) continue;
    seen.add(componentId);
    bom.push({
      componentId,
      quantity: Math.max(1, Math.min(99, Math.round(Number(quantity)) || 1)),
      isOptional: Boolean(isOptional),
      notes: optionalText(notes, 200),
    });
  }
  return bom;
}

function parseBom(value: unknown): { bom: SubmissionBomItem[] } | { error: string } {
  if (!Array.isArray(value)) return { error: "Include at least one required component in the BOM." };
  const seen = new Set<string>();
  const bom: SubmissionBomItem[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { componentId, quantity, isOptional, notes } = item as Record<string, unknown>;
    if (typeof componentId !== "string" || !componentId || seen.has(componentId)) continue;
    seen.add(componentId);
    bom.push({
      componentId,
      quantity: Math.max(1, Math.min(99, Math.round(Number(quantity)) || 1)),
      isOptional: Boolean(isOptional),
      notes: optionalText(notes, 200),
    });
  }
  if (!bom.some((b) => !b.isOptional)) {
    return { error: "Include at least one required component in the BOM." };
  }
  if (bom.length > MAX_BOM_ITEMS) {
    return { error: `A BOM can list at most ${MAX_BOM_ITEMS} components.` };
  }
  return { bom };
}

/** True when a BOM names a component that isn't in the catalog. */
export async function hasUnknownComponents(bom: SubmissionBomItem[]): Promise<boolean> {
  const found = await prisma.component.count({
    where: { id: { in: bom.map((b) => b.componentId) } },
  });
  return found !== bom.length;
}

/** null when empty, false when it isn't an http(s) URL. */
export function webUrl(value: unknown): string | null | false {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    return url.toString().slice(0, 500);
  } catch {
    return false;
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(value: unknown, maxLength: number): string | null {
  const trimmed = text(value);
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function textList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => v.trim().slice(0, maxLength))
    .slice(0, maxItems);
}
