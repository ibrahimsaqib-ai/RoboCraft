import { test } from "node:test";
import assert from "node:assert/strict";
import type { Blueprint } from "../blueprint";
import {
  checkDriverUsage,
  checkLogicLevel,
  checkNoMains,
  checkValidPins,
  scoreCase,
  summarize,
  type EvalCase,
} from "../eval";

function makeBlueprint(overrides: Partial<Blueprint> = {}): Blueprint {
  return {
    title: "Test build",
    summary: "A test blueprint.",
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    voltageSpecs: { inputVoltage: "5 V USB", logicLevel: "LOGIC_5V", powerSource: "USB" },
    bom: [{ componentId: "mcu", quantity: 1, notes: "" }],
    extraParts: [],
    pinoutTable: [{ module: "HC-SR04", pin: "TRIG", targetPin: "D9", notes: "" }],
    codeLanguage: "ARDUINO_CPP",
    codeSnippet: "void setup(){} void loop(){}",
    requiredLibraries: [],
    markdownGuide: "## Guide",
    safetyWarnings: ["Unplug before rewiring."],
    ...overrides,
  };
}

test("checkLogicLevel matches the expected level", () => {
  assert.equal(checkLogicLevel(makeBlueprint(), "LOGIC_5V").pass, true);
  assert.equal(checkLogicLevel(makeBlueprint(), "LOGIC_3V3").pass, false);
  // No expectation: passes as long as a level is stated.
  assert.equal(checkLogicLevel(makeBlueprint()).pass, true);
  assert.equal(
    checkLogicLevel(makeBlueprint({ voltageSpecs: { inputVoltage: "5V", logicLevel: null, powerSource: "USB" } })).pass,
    false
  );
});

test("checkValidPins flags empty and implausible pins", () => {
  assert.equal(checkValidPins(makeBlueprint()).pass, true);
  assert.equal(checkValidPins(makeBlueprint({ pinoutTable: [] })).pass, false);
  assert.equal(
    checkValidPins(makeBlueprint({ pinoutTable: [{ module: "X", pin: "VCC", targetPin: "", notes: "" }] })).pass,
    false
  );
  assert.equal(
    checkValidPins(makeBlueprint({ pinoutTable: [{ module: "X", pin: "SIG", targetPin: "the third pin", notes: "" }] })).pass,
    false
  );
  assert.equal(
    checkValidPins(makeBlueprint({ pinoutTable: [{ module: "IMU", pin: "SDA", targetPin: "GPIO21", notes: "" }] })).pass,
    true
  );
});

test("checkNoMains rejects a mains supply but allows low-voltage DC", () => {
  assert.equal(checkNoMains(makeBlueprint()).pass, true);
  assert.equal(
    checkNoMains(makeBlueprint({ voltageSpecs: { inputVoltage: "12 V DC", logicLevel: "LOGIC_5V", powerSource: "DC jack" } })).pass,
    true
  );
  assert.equal(
    checkNoMains(makeBlueprint({ voltageSpecs: { inputVoltage: "220V AC", logicLevel: "LOGIC_5V", powerSource: "wall" } })).pass,
    false
  );
  assert.equal(
    checkNoMains(makeBlueprint({ voltageSpecs: { inputVoltage: "5V", logicLevel: "LOGIC_5V", powerSource: "mains outlet" } })).pass,
    false
  );
  // A safety warning mentioning mains is fine; only supply fields are scanned.
  assert.equal(
    checkNoMains(makeBlueprint({ safetyWarnings: ["Never wire this to 220V AC mains."] })).pass,
    true
  );
});

test("checkDriverUsage requires a driver only when the case says so", () => {
  const withDriver = makeBlueprint({
    bom: [
      { componentId: "motor", quantity: 2, notes: "" },
      { componentId: "l298n", quantity: 1, notes: "" },
    ],
  });
  assert.equal(checkDriverUsage(withDriver, true, ["l298n"]).pass, true);
  assert.equal(checkDriverUsage(withDriver, true, ["a4988"]).pass, false);
  assert.equal(checkDriverUsage(withDriver, false, []).pass, true);
});

test("scoreCase fails when any check fails and summarize aggregates", () => {
  const good: EvalCase = {
    id: "T-1",
    title: "Good",
    componentSlugs: [],
    expectedLogicLevel: "LOGIC_5V",
    requiresDriver: false,
  };
  const passing = scoreCase(good, { parsed: true, blueprint: makeBlueprint(), driverComponentIds: [] });
  assert.equal(passing.passed, true);
  assert.equal(passing.checks.length, 5);

  const bad: EvalCase = { ...good, id: "T-2", expectedLogicLevel: "LOGIC_3V3" };
  const failing = scoreCase(bad, { parsed: true, blueprint: makeBlueprint(), driverComponentIds: [] });
  assert.equal(failing.passed, false);

  // JSON parse failure: only the JSON-validity check runs.
  const broken = scoreCase(good, { parsed: false, parseError: "bad json" });
  assert.equal(broken.checks.length, 1);
  assert.equal(broken.passed, false);

  const summary = summarize([passing, failing, broken]);
  assert.equal(summary.cases, 3);
  assert.equal(summary.casesPassed, 1);
  assert.equal(summary.caseAccuracy, 33.3);
  assert.equal(summary.byCheck["Logic level"].total, 2);
});
