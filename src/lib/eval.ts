// AI evaluation: criteria checks for generated blueprints (Phase 13). Pure
// functions, no server imports, so the harness and the unit tests share them.

import type { Blueprint, BlueprintFilters } from "@/lib/blueprint";

export interface EvalCase {
  id: string;
  title: string;
  /** Catalog slugs the "student" has selected for this case. */
  componentSlugs: string[];
  filters?: Partial<BlueprintFilters>;
  /** The MCU slug in the selection, used to reason about logic level. */
  mcu?: string;
  /** Expected logic level the design should run at, when known. */
  expectedLogicLevel?: "LOGIC_3V3" | "LOGIC_5V";
  /** True when the selection includes a motor or other part that needs a driver. */
  requiresDriver?: boolean;
  /** A Mentor question to evaluate instead of / alongside the blueprint. */
  mentorQuestion?: string;
}

export interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

export interface CaseResult {
  id: string;
  title: string;
  checks: CheckResult[];
  passed: boolean;
}

// Mains AC as an operating supply is never allowed in a student build. A
// warning that says "do not touch mains" is fine, so only the supply fields
// are scanned, not the safety text or guide.
const MAINS_PATTERN = /\b(110|120|220|230|240)\s*v?(olts)?\s*ac\b|\bmains\b/i;

// A plausible MCU pin token: D13, A0, GPIO4, P1.2, IO21, 3V3, 5V, GND, VIN, SDA...
const PIN_PATTERN =
  /^(d\d+|a\d+|gpio\s*\d+|io\d+|p\d+(\.\d+)?|pin\s*\d+|\d+|3v3|3\.3v|5v|vin|vcc|gnd|sda|scl|tx\d*|rx\d*|mosi|miso|sck|ss|en|rst|a\d+\/d\d+)$/i;

function check(name: string, pass: boolean, detail: string): CheckResult {
  return { name, pass, detail };
}

/** JSON validity: a blueprint that parsed against the schema passed this. */
export function checkJsonValid(parsed: boolean, error?: string): CheckResult {
  return check("JSON validity", parsed, parsed ? "Parsed against schema" : error ?? "Did not parse");
}

/** Logic level matches the expectation for the chosen MCU, when one is set. */
export function checkLogicLevel(bp: Blueprint, expected?: EvalCase["expectedLogicLevel"]): CheckResult {
  if (!expected) {
    return check(
      "Logic level",
      bp.voltageSpecs.logicLevel !== null,
      bp.voltageSpecs.logicLevel ? `Stated ${bp.voltageSpecs.logicLevel}` : "No logic level stated"
    );
  }
  const actual = bp.voltageSpecs.logicLevel;
  return check(
    "Logic level",
    actual === expected,
    actual === expected ? `Correct (${expected})` : `Expected ${expected}, got ${actual ?? "none"}`
  );
}

/** Every pinout row names a module, a module pin and a plausible MCU pin. */
export function checkValidPins(bp: Blueprint): CheckResult {
  const rows = bp.pinoutTable;
  if (rows.length === 0) {
    return check("Valid pins", false, "Pinout table is empty");
  }
  const bad = rows.filter(
    (r) =>
      !r.module.trim() ||
      !r.pin.trim() ||
      !r.targetPin.trim() ||
      !PIN_PATTERN.test(r.targetPin.trim())
  );
  return check(
    "Valid pins",
    bad.length === 0,
    bad.length === 0
      ? `${rows.length} rows, all pins look valid`
      : `${bad.length}/${rows.length} rows have an empty or implausible pin (e.g. "${bad[0].targetPin}")`
  );
}

/** The build never runs on mains AC: supply fields stay low-voltage DC. */
export function checkNoMains(bp: Blueprint): CheckResult {
  const fields = [bp.voltageSpecs.inputVoltage, bp.voltageSpecs.powerSource];
  const offending = fields.find((f) => MAINS_PATTERN.test(f ?? ""));
  return check(
    "No mains AC",
    !offending,
    offending ? `Supply specifies mains: "${offending}"` : "Low-voltage DC supply"
  );
}

/**
 * A part that needs a driver (a DC motor, stepper, high-current actuator) is
 * accompanied by one. `driverComponentIds` is the subset of this case's BOM
 * that the catalog marks as a DRIVER (resolved by the runner).
 */
export function checkDriverUsage(
  bp: Blueprint,
  requiresDriver: boolean | undefined,
  driverComponentIds: string[]
): CheckResult {
  if (!requiresDriver) {
    return check("Driver usage", true, "No driver required for this build");
  }
  const used = bp.bom.some((b) => driverComponentIds.includes(b.componentId));
  return check(
    "Driver usage",
    used,
    used ? "A motor driver is in the BOM" : "Motor present but no driver in the BOM"
  );
}

/** Runs every check for one case and rolls them into a pass/fail. */
export function scoreCase(
  evalCase: EvalCase,
  input: {
    parsed: boolean;
    parseError?: string;
    blueprint?: Blueprint;
    driverComponentIds?: string[];
  }
): CaseResult {
  const checks: CheckResult[] = [checkJsonValid(input.parsed, input.parseError)];

  if (input.parsed && input.blueprint) {
    const bp = input.blueprint;
    checks.push(
      checkLogicLevel(bp, evalCase.expectedLogicLevel),
      checkValidPins(bp),
      checkNoMains(bp),
      checkDriverUsage(bp, evalCase.requiresDriver, input.driverComponentIds ?? [])
    );
  }

  return {
    id: evalCase.id,
    title: evalCase.title,
    checks,
    passed: checks.every((c) => c.pass),
  };
}

export interface EvalSummary {
  cases: number;
  casesPassed: number;
  caseAccuracy: number;
  checks: number;
  checksPassed: number;
  checkAccuracy: number;
  byCheck: Record<string, { passed: number; total: number }>;
}

/** Aggregate accuracy across every case and every individual check. */
export function summarize(results: CaseResult[]): EvalSummary {
  const byCheck: Record<string, { passed: number; total: number }> = {};
  let checks = 0;
  let checksPassed = 0;
  for (const r of results) {
    for (const c of r.checks) {
      checks++;
      if (c.pass) checksPassed++;
      byCheck[c.name] ??= { passed: 0, total: 0 };
      byCheck[c.name].total++;
      if (c.pass) byCheck[c.name].passed++;
    }
  }
  const casesPassed = results.filter((r) => r.passed).length;
  const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 1000) / 10);
  return {
    cases: results.length,
    casesPassed,
    caseAccuracy: pct(casesPassed, results.length),
    checks,
    checksPassed,
    checkAccuracy: pct(checksPassed, checks),
    byCheck,
  };
}
