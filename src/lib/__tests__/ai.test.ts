import { test } from "node:test";
import assert from "node:assert/strict";
import { createSseParser, createThinkFilter, extractJsonObject, stripThinking } from "../ai-text";
import { blueprintCacheKey, parseBlueprint, parseFilters, type BlueprintFilters } from "../blueprint";

test("think filter drops reasoning even when tags split across chunks", () => {
  const filter = createThinkFilter();
  const chunks = ["Hi <th", "ink>secret plan</thi", "nk>there", " <", "b>ok"];
  const out = chunks.map((c) => filter.push(c)).join("") + filter.flush();
  assert.equal(out, "Hi there <b>ok");
  assert.equal(stripThinking("<think>x</think>\nAnswer"), "Answer");
  assert.equal(stripThinking("<think>never closed"), "");
});

test("SSE parser yields data payloads across chunk boundaries", () => {
  const push = createSseParser();
  assert.deepEqual(push('data: {"a":1}\n\nda'), ['{"a":1}']);
  assert.deepEqual(push("ta: [DONE]\n"), ["[DONE]"]);
});

test("extractJsonObject handles fences, prose and garbage", () => {
  assert.deepEqual(extractJsonObject('Sure!\n```json\n{"a": 1}\n```'), { a: 1 });
  assert.deepEqual(extractJsonObject('<think>{"no":1}</think>{"b": 2}'), { b: 2 });
  assert.equal(extractJsonObject("no json here"), null);
  assert.equal(extractJsonObject("[1,2]"), null);
});

const noFilters: BlueprintFilters = { difficulty: null, buildTime: null, domain: null };
const allowed = new Set(["uno", "hcsr04"]);
const valid = {
  title: "Parking Distance Beeper",
  summary: "Beeps faster as an object gets closer.",
  difficulty: "BEGINNER",
  buildTime: "WEEKEND",
  domain: "SENSOR_SYSTEMS",
  voltageSpecs: { inputVoltage: "5 V USB", logicLevel: "LOGIC_5V", powerSource: "USB" },
  bom: [
    { componentId: "uno", quantity: 1, notes: "" },
    { componentId: "esp32", quantity: 1, notes: "not owned" },
    { componentId: "hcsr04", quantity: 2.6, notes: "front" },
  ],
  extraParts: ["Jumper wires"],
  pinoutTable: [{ module: "HC-SR04", pin: "TRIG", targetPin: "D9", notes: "" }, { module: "x" }],
  codeLanguage: "ARDUINO_CPP",
  codeSnippet: "void setup() {}\nvoid loop() { /* measure */ }",
  requiredLibraries: [],
  markdownGuide: "## Overview\n" + "Step by step. ".repeat(10),
  safetyWarnings: ["Unplug USB before rewiring."],
};

test("parseBlueprint keeps only owned parts and valid rows", () => {
  const result = parseBlueprint(valid, allowed, noFilters);
  assert.ok("blueprint" in result, "error" in result ? result.error : "");
  const bp = result.blueprint;
  assert.deepEqual(bp.bom.map((b) => b.componentId), ["uno", "hcsr04"]);
  assert.equal(bp.bom[1].quantity, 3);
  assert.equal(bp.pinoutTable.length, 1);
  assert.equal(bp.voltageSpecs.logicLevel, "LOGIC_5V");
});

test("parseBlueprint enforces user filters and rejects broken replies", () => {
  const forced = parseBlueprint(valid, allowed, { ...noFilters, difficulty: "ADVANCED" });
  assert.ok("blueprint" in forced && forced.blueprint.difficulty === "ADVANCED");
  assert.ok("error" in parseBlueprint(null, allowed, noFilters));
  assert.ok("error" in parseBlueprint({ ...valid, bom: [{ componentId: "esp32" }] }, allowed, noFilters));
  assert.ok("error" in parseBlueprint({ ...valid, domain: "SPACE" }, allowed, noFilters));
  assert.ok("error" in parseBlueprint({ ...valid, codeSnippet: "" }, allowed, noFilters));
});

test("cache key ignores part order and duplicates but not filters", () => {
  const a = blueprintCacheKey(["b", "a", "a"], noFilters);
  assert.equal(a, blueprintCacheKey(["a", "b"], noFilters));
  assert.notEqual(a, blueprintCacheKey(["a", "b"], { ...noFilters, domain: "IOT" }));
  assert.deepEqual(parseFilters({ difficulty: "EASY", domain: "IOT" }), { ...noFilters, domain: "IOT" });
});
