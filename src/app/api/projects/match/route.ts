import { NextRequest, NextResponse } from "next/server";
import {
  BuildTime,
  Difficulty,
  ProjectDomain,
  SourceType,
} from "@prisma/client";
import { matchProjects } from "@/lib/catalog-service";

function parseEnumParam<T extends string>(
  value: string | null,
  allowed: readonly T[],
  label: string
): { value?: T; error?: string } {
  if (!value || value.trim() === "") {
    return {};
  }
  const upper = value.trim().toUpperCase() as T;
  if (!allowed.includes(upper)) {
    return {
      error: `Invalid ${label} "${value}". Allowed values: ${allowed.join(", ")}.`,
    };
  }
  return { value: upper };
}

function parseComponentIds(searchParams: URLSearchParams): string[] {
  const raw = searchParams.getAll("componentIds");
  const ids = raw
    .flatMap((entry) => entry.split(","))
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
  return Array.from(new Set(ids));
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  const difficulty = parseEnumParam(
    sp.get("difficulty"),
    Object.values(Difficulty),
    "difficulty"
  );
  if (difficulty.error) {
    return NextResponse.json({ error: difficulty.error }, { status: 400 });
  }

  const buildTime = parseEnumParam(
    sp.get("buildTime"),
    Object.values(BuildTime),
    "buildTime"
  );
  if (buildTime.error) {
    return NextResponse.json({ error: buildTime.error }, { status: 400 });
  }

  const domain = parseEnumParam(
    sp.get("domain"),
    Object.values(ProjectDomain),
    "domain"
  );
  if (domain.error) {
    return NextResponse.json({ error: domain.error }, { status: 400 });
  }

  const sourceType = parseEnumParam(
    sp.get("sourceType"),
    Object.values(SourceType),
    "sourceType"
  );
  if (sourceType.error) {
    return NextResponse.json({ error: sourceType.error }, { status: 400 });
  }

  const componentIds = parseComponentIds(sp);
  const includeBasicPassives = sp.get("includeBasicPassives") === "true";
  const q = sp.get("q") ?? undefined;

  const payload = await matchProjects(componentIds, {
    difficulty: difficulty.value,
    buildTime: buildTime.value,
    domain: domain.value,
    sourceType: sourceType.value,
    q,
    includeBasicPassives,
  });

  return NextResponse.json(payload);
}
