import test from "node:test";
import assert from "node:assert/strict";
import {
  scoreAndRankProjects,
  type CatalogComponent,
  type MatchableProject,
} from "../matching";

const COMPONENTS: CatalogComponent[] = [
  {
    id: "uno",
    slug: "arduino-uno-r3",
    name: "Arduino Uno R3",
    category: "MCU",
    aliases: ["Uno"],
    equivalentGroup: "MCU_8BIT_ATMEGA",
    isCommonPassive: false,
  },
  {
    id: "nano",
    slug: "arduino-nano",
    name: "Arduino Nano",
    category: "MCU",
    aliases: ["Nano"],
    equivalentGroup: "MCU_8BIT_ATMEGA",
    isCommonPassive: false,
  },
  {
    id: "hcsr04",
    slug: "hc-sr04",
    name: "HC-SR04 Ultrasonic",
    category: "SENSOR",
    aliases: [],
    equivalentGroup: null,
    isCommonPassive: false,
  },
  {
    id: "servo",
    slug: "sg90-servo",
    name: "SG90 Servo",
    category: "ACTUATOR",
    aliases: [],
    equivalentGroup: null,
    isCommonPassive: false,
  },
  {
    id: "resistor",
    slug: "resistor-kit",
    name: "Resistors",
    category: "MISC",
    aliases: [],
    equivalentGroup: null,
    isCommonPassive: true,
  },
  {
    id: "oled",
    slug: "oled-096",
    name: '0.96" OLED',
    category: "DISPLAY",
    aliases: [],
    equivalentGroup: null,
    isCommonPassive: false,
  },
];

const PROJECTS: MatchableProject[] = [
  {
    id: "p1",
    slug: "sonar-rover",
    title: "Sonar Rover",
    summary: "Ultrasonic rover with optional OLED",
    coverImageUrl: null,
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "ROBOTICS",
    sourceType: "CURATED",
    sourceSite: "Arduino Hub",
    externalUrl: "https://example.com/1",
    tags: ["rover", "ultrasonic"],
    buildVerificationsCount: 5,
    bom: [
      {
        componentId: "uno",
        componentSlug: "arduino-uno-r3",
        componentName: "Arduino Uno R3",
        category: "MCU",
        quantity: 1,
        isOptional: false,
        notes: null,
        equivalentGroup: "MCU_8BIT_ATMEGA",
        isCommonPassive: false,
      },
      {
        componentId: "hcsr04",
        componentSlug: "hc-sr04",
        componentName: "HC-SR04 Ultrasonic",
        category: "SENSOR",
        quantity: 1,
        isOptional: false,
        notes: null,
        equivalentGroup: null,
        isCommonPassive: false,
      },
      {
        componentId: "oled",
        componentSlug: "oled-096",
        componentName: '0.96" OLED',
        category: "DISPLAY",
        quantity: 1,
        isOptional: true,
        notes: "Optional status screen",
        equivalentGroup: null,
        isCommonPassive: false,
      },
    ],
  },
  {
    id: "p2",
    slug: "quad-servo-arm",
    title: "Quad Servo Arm",
    summary: "4-servo desktop arm",
    coverImageUrl: null,
    difficulty: "INTERMEDIATE",
    buildTime: "WEEKS",
    domain: "ROBOTICS",
    sourceType: "COMMUNITY",
    sourceSite: null,
    externalUrl: null,
    tags: ["arm", "servo"],
    buildVerificationsCount: 12,
    bom: [
      {
        componentId: "uno",
        componentSlug: "arduino-uno-r3",
        componentName: "Arduino Uno R3",
        category: "MCU",
        quantity: 1,
        isOptional: false,
        notes: null,
        equivalentGroup: "MCU_8BIT_ATMEGA",
        isCommonPassive: false,
      },
      {
        componentId: "servo",
        componentSlug: "sg90-servo",
        componentName: "SG90 Servo",
        category: "ACTUATOR",
        quantity: 4,
        isOptional: false,
        notes: null,
        equivalentGroup: null,
        isCommonPassive: false,
      },
      {
        componentId: "resistor",
        componentSlug: "resistor-kit",
        componentName: "Resistors",
        category: "MISC",
        quantity: 1,
        isOptional: false,
        notes: null,
        equivalentGroup: null,
        isCommonPassive: true,
      },
    ],
  },
  {
    id: "p3",
    slug: "optional-only-project",
    title: "Optional Only Project",
    summary: "Edge case with zero required components",
    coverImageUrl: null,
    difficulty: "BEGINNER",
    buildTime: "WEEKEND",
    domain: "IOT",
    sourceType: "CURATED",
    sourceSite: "Test",
    externalUrl: "https://example.com/3",
    tags: ["edge"],
    buildVerificationsCount: 99,
    bom: [
      {
        componentId: "oled",
        componentSlug: "oled-096",
        componentName: '0.96" OLED',
        category: "DISPLAY",
        quantity: 1,
        isOptional: true,
        notes: null,
        equivalentGroup: null,
        isCommonPassive: false,
      },
    ],
  },
];

test("scores 100% READY match and excludes optional items from penalty", () => {
  const results = scoreAndRankProjects(PROJECTS, ["uno", "hcsr04"], COMPONENTS);

  assert.equal(results.length, 2);
  assert.equal(results[0].slug, "sonar-rover");
  assert.equal(results[0].matchTier, "READY");
  assert.equal(results[0].matchPercentage, 100);
  assert.equal(results[0].missingCount, 0);
  assert.equal(results[0].optionalComponents.length, 1);

  // p2 only matched 1 of 3 required
  assert.equal(results[1].slug, "quad-servo-arm");
  assert.equal(results[1].matchTier, "ALMOST_THERE");
  assert.equal(results[1].missingCount, 2);
  assert.equal(results[1].hasMultiQuantityRequired, true);
});

test("supports equivalentGroup substitute matching", () => {
  const results = scoreAndRankProjects(PROJECTS, ["nano", "hcsr04"], COMPONENTS);

  assert.equal(results[0].slug, "sonar-rover");
  assert.equal(results[0].matchTier, "READY");
  assert.equal(results[0].hasSubstituteMatch, true);
  assert.equal(results[0].substituteMatches.length, 1);
  assert.equal(results[0].substituteMatches[0].ownedSubstitute.id, "nano");
  assert.equal(results[0].substituteMatches[0].required.componentId, "uno");
});

test("includeBasicPassives satisfies isCommonPassive components", () => {
  const results = scoreAndRankProjects(
    PROJECTS,
    ["uno", "servo"],
    COMPONENTS,
    { includeBasicPassives: true }
  );

  const arm = results.find((r) => r.slug === "quad-servo-arm");
  assert.ok(arm);
  assert.equal(arm.matchTier, "READY");
  assert.equal(arm.matchPercentage, 100);
});

test("handles 0-required-component projects without NaN or sorting first", () => {
  const results = scoreAndRankProjects(PROJECTS, [], COMPONENTS);

  assert.equal(results.length, 3);
  assert.equal(results[0].slug, "optional-only-project");
  assert.equal(results[0].matchPercentage, 0);
  assert.ok(!Number.isNaN(results[0].matchPercentage));
});

test("applies difficulty, buildTime, sourceType, and search query filters", () => {
  const results = scoreAndRankProjects(PROJECTS, ["uno", "hcsr04"], COMPONENTS, {
    difficulty: "INTERMEDIATE",
    sourceType: "COMMUNITY",
    q: "arm",
  });

  assert.equal(results.length, 1);
  assert.equal(results[0].slug, "quad-servo-arm");
});
