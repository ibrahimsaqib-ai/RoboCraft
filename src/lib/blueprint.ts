// AI-generated project blueprints: the prompt that asks for one, and strict
// validation of what comes back. The model only sees catalog part names and
// enum filters, never free text from users.

import { createHash } from "node:crypto";
import type { MentorProject } from "@/lib/mentor";
import type { ChatMessage } from "@/lib/nvidia";

export const DIFFICULTIES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const BUILD_TIMES = ["WEEKEND", "WEEKS", "SEMESTER"] as const;
export const DOMAINS = [
  "ROBOTICS",
  "IOT",
  "HOME_AUTOMATION",
  "COMPUTER_VISION",
  "SENSOR_SYSTEMS",
  "WEARABLES",
] as const;
const LOGIC_LEVELS = ["LOGIC_3V3", "LOGIC_5V"] as const;
const CODE_LANGUAGES = ["ARDUINO_CPP", "MICROPYTHON"] as const;

export const MAX_GENERATOR_PARTS = 25;

export type Difficulty = (typeof DIFFICULTIES)[number];
export type BuildTime = (typeof BUILD_TIMES)[number];
export type Domain = (typeof DOMAINS)[number];

export interface BlueprintFilters {
  difficulty: Difficulty | null;
  buildTime: BuildTime | null;
  domain: Domain | null;
}

export interface GeneratorPart {
  id: string;
  name: string;
  category: string;
}

export interface Blueprint {
  title: string;
  summary: string;
  difficulty: Difficulty;
  buildTime: BuildTime;
  domain: Domain;
  voltageSpecs: {
    inputVoltage: string;
    logicLevel: (typeof LOGIC_LEVELS)[number] | null;
    powerSource: string;
  };
  /** Parts from the user's selection that the build uses. */
  bom: Array<{ componentId: string; quantity: number; notes: string }>;
  /** Generic extras such as jumper wires or a resistor. */
  extraParts: string[];
  pinoutTable: Array<{ module: string; pin: string; targetPin: string; notes: string }>;
  codeLanguage: (typeof CODE_LANGUAGES)[number];
  codeSnippet: string;
  requiredLibraries: string[];
  markdownGuide: string;
  safetyWarnings: string[];
}

/** Stable key for a parts + filters request, used to reuse a blueprint. */
export function blueprintCacheKey(componentIds: string[], filters: BlueprintFilters): string {
  const ids = [...new Set(componentIds)].sort();
  const raw = JSON.stringify([ids, filters.difficulty, filters.buildTime, filters.domain]);
  return createHash("sha256").update(raw).digest("hex");
}

export function parseFilters(body: Record<string, unknown>): BlueprintFilters {
  const pick = <T extends string>(value: unknown, allowed: readonly T[]): T | null =>
    typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
  return {
    difficulty: pick(body.difficulty, DIFFICULTIES),
    buildTime: pick(body.buildTime, BUILD_TIMES),
    domain: pick(body.domain, DOMAINS),
  };
}

const SCHEMA_DESCRIPTION = `{
  "title": string (4-80 chars),
  "summary": string (1-2 sentences, under 300 chars),
  "difficulty": "BEGINNER" | "INTERMEDIATE" | "ADVANCED",
  "buildTime": "WEEKEND" | "WEEKS" | "SEMESTER",
  "domain": "ROBOTICS" | "IOT" | "HOME_AUTOMATION" | "COMPUTER_VISION" | "SENSOR_SYSTEMS" | "WEARABLES",
  "voltageSpecs": { "inputVoltage": string, "logicLevel": "LOGIC_3V3" | "LOGIC_5V" | null, "powerSource": string },
  "bom": [ { "componentId": string (an id from the parts list), "quantity": integer 1-20, "notes": string } ],
  "extraParts": [ string ] (generic consumables only, e.g. "Jumper wires", "220 ohm resistor"; at most 6),
  "pinoutTable": [ { "module": string (the sensor/actuator/driver, never the microcontroller), "pin": string (that module's pin, e.g. "TRIG", "VCC"), "targetPin": string (where it connects: a microcontroller pin like "D9", "GPIO18", "5V", "GND", or another module's pin), "notes": string } ] (one row per wire),
  "codeLanguage": "ARDUINO_CPP" | "MICROPYTHON",
  "codeSnippet": string (complete, compilable sketch with comments),
  "requiredLibraries": [ string ],
  "markdownGuide": string (Markdown with "## Overview", "## Wiring", "## Upload the code", "## Test it" and "## Troubleshooting" sections, using numbered steps),
  "safetyWarnings": [ string ] (2-5 specific warnings)
}`;

export function buildGeneratorMessages(parts: GeneratorPart[], filters: BlueprintFilters): ChatMessage[] {
  const system = `You are RoboCraft's project designer. You design one complete, safe, beginner-friendly electronics project from the parts a student already owns.

Rules:
- Use only parts from the list, referenced by their exact "id" in "bom". You don't have to use every part, but include a microcontroller if one is listed. Generic consumables (jumper wires, breadboard, resistors, USB cable) may go in "extraParts"; never add other modules or sensors.
- Wiring must be electrically correct: match logic levels (add a level shifter note or choose safe pins), never power motors or servos from a microcontroller's 5V pin when they need more current, and share ground between supplies.
- Never involve mains (110-240 V AC) wiring.
- Write every text field in plain English. Do not use decorative symbols such as arrows, bullets, em dashes or multiplication signs; write words instead (for example "to", "and", "x2" becomes "2 pieces").
- The code must match the pinout table exactly.
- Reply with one JSON object only, no prose and no code fences, following this schema:
${SCHEMA_DESCRIPTION}`;

  const wanted = [
    filters.difficulty && `difficulty ${filters.difficulty}`,
    filters.buildTime && `build time ${filters.buildTime}`,
    filters.domain && `domain ${filters.domain}`,
  ].filter(Boolean);

  const user = `Parts the student owns:
${parts.map((p) => `- id: ${p.id} | ${p.name} (${p.category})`).join("\n")}

${wanted.length ? `The project must match: ${wanted.join(", ")}.` : "Pick whatever difficulty, build time and domain fit these parts best."}
Design the project now.`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

/**
 * Checks a model reply against the blueprint schema. BOM entries must name
 * parts the user selected; anything else is dropped. Enum filters the user
 * set win over what the model picked.
 */
export function parseBlueprint(
  raw: unknown,
  allowedIds: Set<string>,
  filters: BlueprintFilters
): { blueprint: Blueprint } | { error: string } {
  if (typeof raw !== "object" || raw === null) return { error: "Reply was not a JSON object." };
  const data = raw as Record<string, unknown>;

  const title = str(data.title, 120);
  const summary = str(data.summary, 600);
  if (title.length < 4) return { error: "Missing title." };
  if (summary.length < 10) return { error: "Missing summary." };

  const difficulty = filters.difficulty ?? oneOf(data.difficulty, DIFFICULTIES);
  const buildTime = filters.buildTime ?? oneOf(data.buildTime, BUILD_TIMES);
  const domain = filters.domain ?? oneOf(data.domain, DOMAINS);
  if (!difficulty || !buildTime || !domain) {
    return { error: "difficulty, buildTime and domain must use the allowed values." };
  }

  const seen = new Set<string>();
  const bom: Blueprint["bom"] = [];
  for (const item of list(data.bom)) {
    const componentId = str(item.componentId, 100);
    if (!allowedIds.has(componentId) || seen.has(componentId)) continue;
    seen.add(componentId);
    bom.push({
      componentId,
      quantity: Math.max(1, Math.min(20, Math.round(Number(item.quantity)) || 1)),
      notes: str(item.notes, 200),
    });
  }
  if (bom.length === 0) return { error: "bom must use ids from the parts list." };

  const pinoutTable = list(data.pinoutTable)
    .map((row) => ({
      module: str(row.module, 80),
      pin: str(row.pin, 60),
      targetPin: str(row.targetPin, 60),
      notes: str(row.notes, 200),
    }))
    .filter((row) => row.module && row.pin && row.targetPin)
    .slice(0, 60);
  if (pinoutTable.length === 0) return { error: "pinoutTable is empty." };

  const codeSnippet =
    typeof data.codeSnippet === "string" ? data.codeSnippet.replace(/\r\n/g, "\n").trim().slice(0, 20_000) : "";
  if (codeSnippet.length < 20) return { error: "codeSnippet is missing." };

  const markdownGuide = str(data.markdownGuide, 30_000, false);
  if (markdownGuide.length < 100) return { error: "markdownGuide is too short." };

  const specs = (typeof data.voltageSpecs === "object" && data.voltageSpecs !== null
    ? data.voltageSpecs
    : {}) as Record<string, unknown>;

  return {
    blueprint: {
      title,
      summary,
      difficulty,
      buildTime,
      domain,
      voltageSpecs: {
        inputVoltage: str(specs.inputVoltage, 80),
        logicLevel: oneOf(specs.logicLevel, LOGIC_LEVELS),
        powerSource: str(specs.powerSource, 160),
      },
      bom,
      extraParts: strings(data.extraParts, 6, 80),
      pinoutTable,
      codeLanguage: oneOf(data.codeLanguage, CODE_LANGUAGES) ?? "ARDUINO_CPP",
      codeSnippet,
      requiredLibraries: strings(data.requiredLibraries, 10, 80),
      markdownGuide,
      safetyWarnings: strings(data.safetyWarnings, 8, 300),
    },
  };
}

/** Grounds the Project Mentor in a blueprint. */
export function blueprintToMentorProject(
  blueprint: Blueprint,
  componentNames: Map<string, string>
): MentorProject {
  return {
    title: blueprint.title,
    summary: blueprint.summary,
    difficulty: blueprint.difficulty,
    buildTime: blueprint.buildTime,
    domain: blueprint.domain,
    sourceType: "AI_BLUEPRINT",
    sourceSite: null,
    externalUrl: null,
    bom: [
      ...blueprint.bom.map((item) => ({
        componentName: componentNames.get(item.componentId) ?? item.componentId,
        quantity: item.quantity,
        isOptional: false,
        notes: item.notes || null,
      })),
      ...blueprint.extraParts.map((name) => ({
        componentName: name,
        quantity: 1,
        isOptional: false,
        notes: "generic extra",
      })),
    ],
    pinoutTable: blueprint.pinoutTable,
    inputVoltage: blueprint.voltageSpecs.inputVoltage || null,
    logicLevel: blueprint.voltageSpecs.logicLevel,
    powerSource: blueprint.voltageSpecs.powerSource || null,
    safetyWarnings: blueprint.safetyWarnings,
    codeSnippet: blueprint.codeSnippet,
    codeLanguage: blueprint.codeLanguage,
    requiredLibraries: blueprint.requiredLibraries,
    markdownGuide: blueprint.markdownGuide,
  };
}

function str(value: unknown, max: number, collapse = true): string {
  if (typeof value !== "string") return "";
  const text = collapse ? value.replace(/\s+/g, " ").trim() : value.replace(/\r\n/g, "\n").trim();
  return text.slice(0, max);
}

function strings(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => str(v, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function list(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value)
    ? value.filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    : [];
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}
