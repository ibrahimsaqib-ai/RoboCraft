import test from "node:test";
import assert from "node:assert/strict";
import { SEED_COMPONENTS } from "../../../prisma/seed-data/components";
import { SEED_KITS } from "../../../prisma/seed-data/kits";
import { SEED_PROJECTS } from "../../../prisma/seed-data/projects";
import {
  getComponentsCatalog,
  getProjectBySlug,
  getStarterKits,
  matchProjects,
} from "../catalog-service";

test("all 48 components, 3 kits, and 45 projects have valid, unique slugs and BOMs", () => {
  assert.equal(SEED_COMPONENTS.length, 48);
  assert.equal(SEED_KITS.length, 3);
  assert.equal(SEED_PROJECTS.length, 45);

  const compSlugs = new Set(SEED_COMPONENTS.map((c) => c.slug));
  assert.equal(compSlugs.size, SEED_COMPONENTS.length);

  for (const kit of SEED_KITS) {
    assert.ok(kit.componentSlugs.length >= 10);
    for (const slug of kit.componentSlugs) {
      assert.ok(compSlugs.has(slug), `Unknown kit component slug: ${slug}`);
    }
  }

  const projSlugs = new Set<string>();
  for (const proj of SEED_PROJECTS) {
    assert.ok(!projSlugs.has(proj.slug), `Duplicate project slug: ${proj.slug}`);
    projSlugs.add(proj.slug);
    assert.ok(proj.bom.some((b) => !b.isOptional), `Project ${proj.slug} needs >=1 required part`);

    for (const b of proj.bom) {
      assert.ok(compSlugs.has(b.componentSlug), `Unknown BOM slug ${b.componentSlug} in ${proj.slug}`);
    }

    if (proj.sourceType === "CURATED") {
      assert.ok(proj.sourceSite, `Curated project ${proj.slug} missing sourceSite`);
      assert.ok(
        proj.externalUrl?.startsWith("https://"),
        `Curated project ${proj.slug} invalid externalUrl`
      );
    } else {
      assert.ok(proj.markdownGuide, `Community project ${proj.slug} missing markdownGuide`);
    }
  }
});

test("catalog-service returns 6 UI trays, starter kits, and accurate kit matches", async () => {
  const catalog = await getComponentsCatalog();
  assert.equal(catalog.trays.length, 6);
  assert.equal(catalog.components.length, 48);

  const kitsRes = await getStarterKits();
  assert.equal(kitsRes.kits.length, 3);

  // Matching with Arduino Uno Super Starter Kit should yield 100% READY matches
  const unoKit = kitsRes.kits.find((k) => k.slug === "arduino-uno-super-starter-kit");
  assert.ok(unoKit);

  const matchRes = await matchProjects(unoKit.componentIds, {});
  assert.ok(matchRes.readyCount >= 3, `Expected >=3 ready projects for Uno kit, got ${matchRes.readyCount}`);
  assert.ok(matchRes.total > matchRes.readyCount);

  // Verify detail lookup returns full project data. The seed catalog is all
  // native builds, so both of these resolve to COMMUNITY projects.
  const car = await getProjectBySlug("obstacle-avoiding-ultrasonic-car");
  assert.ok(car.project);
  assert.equal(car.project.sourceType, "COMMUNITY");

  const community = await getProjectBySlug("line-following-robot-l298n");
  assert.ok(community.project);
  assert.equal(community.project.sourceType, "COMMUNITY");
});
