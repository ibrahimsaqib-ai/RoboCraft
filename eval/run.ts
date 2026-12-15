/**
 * AI evaluation harness (Phase 13). Resolves each case's catalog parts, asks
 * the real generator for a blueprint, scores it against the criteria in
 * src/lib/eval.ts, and writes an accuracy report to eval/results/.
 *
 * Needs DATABASE_URL (to resolve parts) and NVIDIA_API_KEY (to generate).
 * Both are read from .env, the same as the app.
 *
 *   npm run eval                 # every case
 *   npm run eval -- --limit 5    # first 5 cases
 *   npm run eval -- --case EV-01 # one case
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { prisma } from "@/lib/prisma";
import { designBlueprint } from "@/lib/blueprint-service";
import { parseFilters, type GeneratorPart } from "@/lib/blueprint";
import { isNvidiaConfigured } from "@/lib/nvidia";
import { scoreCase, summarize, type CaseResult, type EvalCase } from "@/lib/eval";

const HERE = dirname(fileURLToPath(import.meta.url));

interface Dataset {
  version: string;
  cases: EvalCase[];
}

function parseArgs(argv: string[]) {
  let limit = Infinity;
  let only: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--limit") limit = Number.parseInt(argv[++i] ?? "", 10) || Infinity;
    else if (argv[i] === "--case") only = argv[++i] ?? null;
  }
  return { limit, only };
}

async function main() {
  const { limit, only } = parseArgs(process.argv.slice(2));

  if (!isNvidiaConfigured()) {
    console.error("NVIDIA_API_KEY is not set. Add it to .env before running the evaluation.");
    process.exitCode = 1;
    return;
  }

  const dataset = JSON.parse(readFileSync(join(HERE, "dataset.json"), "utf8")) as Dataset;
  let cases = dataset.cases;
  if (only) cases = cases.filter((c) => c.id === only);
  cases = cases.slice(0, limit);
  if (cases.length === 0) {
    console.error("No cases to run.");
    process.exitCode = 1;
    return;
  }

  // Resolve every slug the run needs in one query, so a slow generation never
  // leaves a pooled DB connection idle long enough to be reset mid-run.
  const allSlugs = [...new Set(cases.flatMap((c) => c.componentSlugs))];
  const allComponents = await prisma.component.findMany({
    where: { slug: { in: allSlugs } },
    select: { id: true, name: true, category: true, slug: true },
  });
  const catalog = new Map(allComponents.map((c) => [c.slug, c]));
  await prisma.$disconnect();

  console.log(`Running ${cases.length} case(s) against the generator...\n`);
  const results: CaseResult[] = [];

  for (const evalCase of cases) {
    process.stdout.write(`${evalCase.id}  ${evalCase.title.padEnd(38)} `);

    const components = evalCase.componentSlugs
      .map((s) => catalog.get(s))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    const bySlug = new Map(components.map((c) => [c.slug, c]));
    const missing = evalCase.componentSlugs.filter((s) => !bySlug.has(s));
    if (missing.length > 0) {
      const result: CaseResult = {
        id: evalCase.id,
        title: evalCase.title,
        checks: [
          { name: "Catalog parts", pass: false, detail: `Unknown slug(s): ${missing.join(", ")}` },
        ],
        passed: false,
      };
      results.push(result);
      console.log("SKIP (unknown parts)");
      continue;
    }

    const parts: GeneratorPart[] = components.map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
    }));
    const driverComponentIds = components.filter((c) => c.category === "DRIVER").map((c) => c.id);
    const filters = parseFilters(evalCase.filters ?? {});

    try {
      const { blueprint } = await designBlueprint({ parts, filters });
      const result = scoreCase(evalCase, { parsed: true, blueprint, driverComponentIds });
      results.push(result);
      console.log(result.passed ? "PASS" : `FAIL (${failedNames(result)})`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const result = scoreCase(evalCase, { parsed: false, parseError: message });
      results.push(result);
      console.log(`FAIL (generation: ${message})`);
    }
  }

  const summary = summarize(results);
  console.log("\n--- Summary ---");
  console.log(`Cases passed:  ${summary.casesPassed}/${summary.cases}  (${summary.caseAccuracy}%)`);
  console.log(`Checks passed: ${summary.checksPassed}/${summary.checks}  (${summary.checkAccuracy}%)`);
  console.log("By check:");
  for (const [name, c] of Object.entries(summary.byCheck)) {
    console.log(`  ${name.padEnd(16)} ${c.passed}/${c.total}`);
  }

  const resultsDir = join(HERE, "results");
  mkdirSync(resultsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const payload = {
    runAt: new Date().toISOString(),
    datasetVersion: dataset.version,
    summary,
    results,
  };
  writeFileSync(join(resultsDir, `${stamp}.json`), JSON.stringify(payload, null, 2));
  writeFileSync(join(resultsDir, "latest.json"), JSON.stringify(payload, null, 2));
  console.log(`\nWrote eval/results/latest.json`);
}

function failedNames(result: CaseResult): string {
  return result.checks
    .filter((c) => !c.pass)
    .map((c) => c.name)
    .join(", ");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
