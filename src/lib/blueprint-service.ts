// Loading and creating AI blueprints (server only).

import { Prisma } from "@prisma/client";
import { extractJsonObject } from "@/lib/ai-text";
import {
  blueprintCacheKey,
  blueprintToMentorProject,
  buildGeneratorMessages,
  parseBlueprint,
  type Blueprint,
  type BlueprintFilters,
  type GeneratorPart,
} from "@/lib/blueprint";
import { completeChat, nvidiaModel } from "@/lib/nvidia";
import { prisma } from "@/lib/prisma";

export async function getBlueprintById(id: string) {
  const row = await prisma.generatedBlueprint.findUnique({
    where: { id },
    include: { createdBy: { select: { username: true } } },
  });
  if (!row) return null;

  const blueprint = row.blueprint as unknown as Blueprint;
  const components = await prisma.component.findMany({
    where: { id: { in: blueprint.bom.map((b) => b.componentId) } },
    select: { id: true, name: true, slug: true, category: true },
  });
  const componentNames = new Map(components.map((c) => [c.id, c.name]));

  return {
    id: row.id,
    createdAt: row.createdAt,
    model: row.model,
    createdBy: row.createdBy?.username ?? null,
    blueprint,
    components,
    mentorProject: blueprintToMentorProject(blueprint, componentNames),
  };
}

export interface BlueprintListItem {
  id: string;
  title: string;
  summary: string;
  difficulty: string;
  buildTime: string;
  domain: string;
  createdAt: Date;
}

/**
 * One page of the AI blueprints a user has generated, newest first, plus the
 * total so the list can paginate. The title/summary live in the blueprint
 * JSON, so they're read out of it here.
 */
export async function listUserBlueprints(
  userId: string,
  { skip, take }: { skip: number; take: number }
): Promise<{ items: BlueprintListItem[]; total: number }> {
  const [rows, total] = await Promise.all([
    prisma.generatedBlueprint.findMany({
      where: { createdById: userId },
      select: { id: true, blueprint: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.generatedBlueprint.count({ where: { createdById: userId } }),
  ]);

  const items = rows.map((row) => {
    const bp = row.blueprint as unknown as Blueprint;
    return {
      id: row.id,
      title: bp.title,
      summary: bp.summary,
      difficulty: bp.difficulty,
      buildTime: bp.buildTime,
      domain: bp.domain,
      createdAt: row.createdAt,
    };
  });

  return { items, total };
}

/** A cached blueprint for these parts and filters, if one exists. */
export async function findCachedBlueprint(componentIds: string[], filters: BlueprintFilters) {
  return prisma.generatedBlueprint.findUnique({
    where: { cacheKey: blueprintCacheKey(componentIds, filters) },
    select: { id: true },
  });
}

/**
 * Asks the model for a blueprint and returns it, without storing it. Retries
 * once with the validation error when the first reply doesn't fit the schema.
 * Used directly by the AI evaluation harness (which never persists).
 */
export async function designBlueprint(input: {
  parts: GeneratorPart[];
  filters: BlueprintFilters;
  signal?: AbortSignal;
}): Promise<{ blueprint: Blueprint; model: string }> {
  const { parts, filters, signal } = input;
  const allowedIds = new Set(parts.map((p) => p.id));
  const model = nvidiaModel("generator");
  const messages = buildGeneratorMessages(parts, filters);

  // A full design takes the model about 75 s; leave room for one retry
  // inside the route's time limit, but don't start one that can't finish.
  const deadline = Date.now() + 220_000;
  let blueprint: Blueprint | null = null;
  let lastError = "";
  for (let attempt = 0; attempt < 2 && !blueprint; attempt++) {
    const remaining = deadline - Date.now();
    if (attempt > 0 && remaining < 90_000) break;
    const reply = await completeChat({
      model,
      messages,
      signal,
      temperature: 0.5,
      maxTokens: 10_000,
      timeoutMs: Math.min(160_000, remaining),
    });
    const result = parseBlueprint(extractJsonObject(reply), allowedIds, filters);
    if ("blueprint" in result) {
      blueprint = result.blueprint;
    } else {
      lastError = result.error;
      messages.push(
        { role: "assistant", content: reply.slice(0, 8_000) },
        {
          role: "user",
          content: `That reply didn't match the schema: ${result.error} Reply again with the corrected JSON object only.`,
        }
      );
    }
  }
  if (!blueprint) throw new BlueprintError(`The AI's design was incomplete (${lastError}). Try again.`);
  return { blueprint, model };
}

/**
 * Asks the model for a blueprint and stores it, reusing an identical cached
 * request. Retries once on a schema miss.
 */
export async function generateBlueprint(input: {
  parts: GeneratorPart[];
  filters: BlueprintFilters;
  userId: string;
  signal?: AbortSignal;
}): Promise<{ id: string }> {
  const { parts, filters, userId, signal } = input;
  const allowedIds = new Set(parts.map((p) => p.id));
  const { blueprint, model } = await designBlueprint({ parts, filters, signal });

  const cacheKey = blueprintCacheKey([...allowedIds], filters);
  try {
    const row = await prisma.generatedBlueprint.create({
      data: {
        cacheKey,
        componentIds: [...allowedIds].sort(),
        difficulty: filters.difficulty,
        buildTime: filters.buildTime,
        domain: filters.domain,
        blueprint: blueprint as unknown as Prisma.InputJsonValue,
        model,
        createdById: userId,
      },
      select: { id: true },
    });
    return row;
  } catch (err) {
    // Two identical requests raced; keep the one that landed first.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const existing = await prisma.generatedBlueprint.findUnique({
        where: { cacheKey },
        select: { id: true },
      });
      if (existing) return existing;
    }
    throw err;
  }
}

export class BlueprintError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BlueprintError";
  }
}
