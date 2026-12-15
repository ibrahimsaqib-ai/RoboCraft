// API authorization and input-validation suite (Phase 13). Covers 401
// (unauthenticated), 403 (non-moderator), 404 (cross-user / missing) and 400
// (invalid input) across the /api/* routes. getCurrentUser and prisma are
// mocked so the handlers run without a request scope or a real database.
//
// Run with: tsx --test --experimental-test-module-mocks (see package.json).

import { test, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";

// Mutable state the mocks read, so each test controls auth and DB answers.
const authState: { user: Record<string, unknown> | null } = { user: null };
const db: Record<string, unknown> = {};

mock.module("../../lib/auth", {
  namedExports: {
    getCurrentUser: async () => authState.user,
    isModerator: (u: { role?: string } | null) => u?.role === "ADMIN" || u?.role === "MODERATOR",
    isSupabaseConfigured: () => true,
  },
});

mock.module("../../lib/prisma", {
  namedExports: {
    prisma: {
      project: {
        findUnique: async () => db.project ?? null,
        deleteMany: async () => db.projectDeleteMany ?? { count: 0 },
      },
      generatedBlueprint: {
        findUnique: async () => db.blueprint ?? null,
        deleteMany: async () => db.blueprintDeleteMany ?? { count: 0 },
      },
      user: {
        findUnique: async () => db.user ?? null,
        update: async () => db.user ?? {},
      },
      componentRequest: { create: async () => ({ id: "cr1" }) },
    },
  },
});

const STUDENT = { id: "user-a", username: "student", role: "STUDENT", email: "a@test.dev", name: null, avatarUrl: null, githubUrl: null, defaultCodeLanguage: null };
const MODERATOR = { ...STUDENT, id: "mod-1", username: "mod", role: "MODERATOR" };

function jsonReq(method: string, body: unknown) {
  return new Request("http://localhost/api", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }) as never;
}

const ctx = <T extends Record<string, string>>(params: T) => ({
  params: Promise.resolve(params),
});

beforeEach(() => {
  authState.user = null;
  for (const key of Object.keys(db)) delete db[key];
});

// --- 401: unauthenticated ---------------------------------------------------

test("401 when unauthenticated", async () => {
  authState.user = null;

  const settings = await import("../../app/api/settings/route");
  assert.equal((await settings.PATCH(jsonReq("PATCH", { name: "x" }))).status, 401);

  const fbBlueprint = await import("../../app/api/feedback/blueprint/route");
  assert.equal((await fbBlueprint.POST(jsonReq("POST", { blueprintId: "b1", helpful: true }))).status, 401);

  const fbMentor = await import("../../app/api/feedback/mentor/route");
  assert.equal((await fbMentor.POST(jsonReq("POST", { helpful: true, question: "q", answer: "a" }))).status, 401);

  const myProjects = await import("../../app/api/my-projects/[id]/route");
  assert.equal((await myProjects.PUT(jsonReq("PUT", {}), ctx({ id: "p1" }))).status, 401);
  assert.equal((await myProjects.DELETE(jsonReq("DELETE", undefined), ctx({ id: "p1" }))).status, 401);

  const blueprints = await import("../../app/api/blueprints/[id]/route");
  assert.equal((await blueprints.DELETE(jsonReq("DELETE", undefined), ctx({ id: "b1" }))).status, 401);

  const moderation = await import("../../app/api/admin/moderation/route");
  assert.equal((await moderation.POST(jsonReq("POST", { type: "project", id: "p1", decision: "APPROVED" }))).status, 401);

  const compReq = await import("../../app/api/components/request/route");
  assert.equal((await compReq.POST(jsonReq("POST", { name: "Thing", category: "SENSOR" }))).status, 401);

  const generate = await import("../../app/api/projects/generate/route");
  assert.equal((await generate.POST(jsonReq("POST", { componentIds: ["c1"] }))).status, 401);

  const bookmark = await import("../../app/api/projects/[slug]/bookmark/route");
  assert.equal((await bookmark.POST(jsonReq("POST", undefined), ctx({ slug: "s1" }))).status, 401);

  const verify = await import("../../app/api/projects/[slug]/verify/route");
  assert.equal((await verify.POST(jsonReq("POST", undefined), ctx({ slug: "s1" }))).status, 401);
});

// --- 403: authenticated but not a moderator ---------------------------------

test("403 when a non-moderator posts to the moderation API", async () => {
  authState.user = STUDENT;
  const moderation = await import("../../app/api/admin/moderation/route");
  const res = await moderation.POST(jsonReq("POST", { type: "project", id: "p1", decision: "APPROVED" }));
  assert.equal(res.status, 403);
});

// --- 404: cross-user or missing resource ------------------------------------

test("404 when deleting a project owned by someone else", async () => {
  authState.user = STUDENT;
  db.project = { authorId: "someone-else", status: "PENDING" };
  const myProjects = await import("../../app/api/my-projects/[id]/route");
  const res = await myProjects.DELETE(jsonReq("DELETE", undefined), ctx({ id: "p1" }));
  assert.equal(res.status, 404);
});

test("404 when deleting a blueprint created by someone else", async () => {
  authState.user = STUDENT;
  db.blueprint = { createdById: "someone-else" };
  const blueprints = await import("../../app/api/blueprints/[id]/route");
  const res = await blueprints.DELETE(jsonReq("DELETE", undefined), ctx({ id: "b1" }));
  assert.equal(res.status, 404);
});

test("404 when bookmarking a project that does not exist", async () => {
  authState.user = STUDENT;
  db.project = null;
  const bookmark = await import("../../app/api/projects/[slug]/bookmark/route");
  const res = await bookmark.POST(jsonReq("POST", undefined), ctx({ slug: "nope" }));
  assert.equal(res.status, 404);
});

test("404 when verifying a project that is not approved", async () => {
  authState.user = STUDENT;
  db.project = { id: "p1", status: "PENDING" };
  const verify = await import("../../app/api/projects/[slug]/verify/route");
  const res = await verify.POST(jsonReq("POST", undefined), ctx({ slug: "s1" }));
  assert.equal(res.status, 404);
});

// --- 400: invalid input -----------------------------------------------------

test("400 on invalid input for authenticated requests", async () => {
  authState.user = STUDENT;

  const settings = await import("../../app/api/settings/route");
  assert.equal((await settings.PATCH(jsonReq("PATCH", { defaultCodeLanguage: "RUST" }))).status, 400);
  assert.equal((await settings.PATCH(jsonReq("PATCH", {}))).status, 400);

  const fbBlueprint = await import("../../app/api/feedback/blueprint/route");
  assert.equal((await fbBlueprint.POST(jsonReq("POST", { blueprintId: "b1" }))).status, 400);

  const fbMentor = await import("../../app/api/feedback/mentor/route");
  assert.equal((await fbMentor.POST(jsonReq("POST", { helpful: true }))).status, 400);

  const compReq = await import("../../app/api/components/request/route");
  assert.equal((await compReq.POST(jsonReq("POST", { name: "a", category: "SENSOR" }))).status, 400);
  assert.equal((await compReq.POST(jsonReq("POST", { name: "Valid name", category: "NOPE" }))).status, 400);

  const generate = await import("../../app/api/projects/generate/route");
  assert.equal((await generate.POST(jsonReq("POST", { componentIds: [] }))).status, 400);

  // my-projects PUT reaches body validation only after the ownership check.
  db.project = { authorId: STUDENT.id, status: "PENDING", slug: "s1" };
  const myProjects = await import("../../app/api/my-projects/[id]/route");
  assert.equal((await myProjects.PUT(jsonReq("PUT", undefined), ctx({ id: "p1" }))).status, 400);

  // moderation: a moderator sending a malformed payload.
  authState.user = MODERATOR;
  const moderation = await import("../../app/api/admin/moderation/route");
  assert.equal((await moderation.POST(jsonReq("POST", { type: "project" }))).status, 400);
});
