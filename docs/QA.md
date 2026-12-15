# RoboCraft QA and Testing (Phase 13)

This document records the testing evidence for RoboCraft: the AI evaluation set,
the automated API and authorization tests, the functional test-case table, the
user and device testing protocol, the dependency audit, and the Lighthouse
targets.

Live site: https://robocraft-gamma.vercel.app

---

## 1. Automated test coverage

Run everything with:

```
npm run typecheck
npm run lint
npm test
```

| Suite | File | Covers |
| --- | --- | --- |
| AI blueprint validation | `src/lib/__tests__/ai.test.ts` | JSON extraction, schema parsing, filters, cache keys |
| AI evaluation criteria | `src/lib/__tests__/eval.test.ts` | Logic level, valid pins, no mains AC, driver usage, scoring |
| API and authorization | `src/lib/__tests__/api-auth.test.ts` | 401, 403, 404, 400 across the `/api/*` routes |
| Matching engine | `src/lib/__tests__/matching.test.ts` | Component-first match scoring and edge cases |
| Mentor prompt | `src/lib/__tests__/mentor.test.ts` | Message validation, system prompt grounding |
| Review and emails | `src/lib/__tests__/review.test.ts` | Moderation decision records |
| Markdown and highlight | `src/lib/__tests__/safe-markdown.test.ts`, `highlight.test.ts` | Safe rendering, code highlighting |

The API suite mocks `getCurrentUser` and `prisma` (Node test module mocking,
enabled by the `--experimental-test-module-mocks` flag in the `test` script) so
each route handler runs without a request scope or a live database.

---

## 2. AI evaluation set

- Dataset: `eval/dataset.json`, 24 realistic component combinations across all
  six domains, each with the catalog parts a student would pick and the
  criteria a correct blueprint must meet.
- Criteria checked per case: JSON validity, correct logic level for the chosen
  MCU, valid and plausible pin assignments, no mains AC as the operating
  supply, and a motor driver present when the build needs one.
- Validators live in `src/lib/eval.ts` and are unit tested in
  `src/lib/__tests__/eval.test.ts`.

Run the full pipeline against the live model (needs `DATABASE_URL` and
`NVIDIA_API_KEY` in `.env`):

```
npm run eval                 # every case
npm run eval -- --limit 5    # first five cases
npm run eval -- --case EV-01 # a single case
```

The harness prints a per-case pass or fail line and an accuracy summary, and
writes a full report to `eval/results/latest.json`. Record the case accuracy and
per-check accuracy after each run in the log below.

### Accuracy log

| Date | Prompt version | Cases passed | Case accuracy | Check accuracy | Notes |
| --- | --- | --- | --- | --- | --- |
| _run pending_ | v2 | | | | Record `npm run eval` output here |

### Prompt refinement notes (v1 vs v2)

The generator prompt lives in `src/lib/blueprint.ts` (`buildGeneratorMessages`
and the schema block) and the Mentor prompt in `src/lib/mentor.ts`.

- v1: asked for a project from the selected parts with a JSON schema.
  Observed issues during development: occasional prose around the JSON, logic
  level sometimes omitted, and parts outside the user's selection appearing in
  the BOM.
- v2 (current): the schema block spells out every field and its allowed enum
  values; the parser (`parseBlueprint`) drops any BOM entry whose id is not in
  the user's selection, coerces quantities, discards malformed pinout rows, and
  forces the user's difficulty, build time and domain filters. The route retries
  once with the validation error when the first reply misses the schema. These
  changes are what the evaluation set measures.

---

## 3. Functional test-case table

Priority: H (must pass before launch), M (should pass), L (nice to have).
Guest means no account required.

| ID | Area | Steps | Expected result | Priority |
| --- | --- | --- | --- | --- |
| TC-01 | Landing | Open `/` | Value proposition, workflow preview, and CTAs to sign up, sign in, and explore | H |
| TC-02 | Discovery (guest) | Open `/discover`, add parts via search | Chips appear, match feed updates, no login prompt | H |
| TC-03 | Starter kit | On `/discover` pick a 1-click starter kit | 20+ parts load into the inventory | M |
| TC-04 | Basic passives toggle | Enable "I have basic passives" | Passives count toward matches | M |
| TC-05 | Match tiers | Select parts for a known project | Project shows under "Ready to build" at 100% | H |
| TC-06 | Partial match | Select most but not all parts | Project shows under "Almost there" with missing count and quantity | H |
| TC-07 | Substitute match | Select an equivalent-group part | Project shows "compatible substitute" pill | M |
| TC-08 | Filters + search | Apply difficulty, build time, domain, keyword together | Feed narrows correctly, no crash on empty result | H |
| TC-09 | Share inventory | Copy the URL with selected parts, open in a new tab | Same inventory restores from the URL | M |
| TC-10 | Curated detail | Open a curated project | Summary, badges, owned vs missing BOM, "View full guide" link, no scraped content | H |
| TC-11 | Native detail | Open a community project | BOM table, schematic viewer (pan and zoom), pinout, power card, code block with copy, markdown guide | H |
| TC-12 | Login gates | As a guest, try to bookmark, verify, submit, generate, or chat | Each prompts sign in or sign up | H |
| TC-13 | Sign up | Create an account (OAuth or email) and claim a username | Account created, unique username enforced | H |
| TC-14 | Login | Sign in as a returning user | Navbar shows handle, avatar, and menu | H |
| TC-15 | Bookmark | Bookmark a project, open `/bookmarks` | Project listed; unbookmark removes it | H |
| TC-16 | Build verify | Click "I built this" | Counter increments; toggling off decrements | M |
| TC-17 | Submit | Publish a project with BOM, schematic, pinout, markdown | Enters PENDING; client and server validation block bad input | H |
| TC-18 | Request component | Use the "Request component addition" modal | Writes a ComponentRequest | M |
| TC-19 | Moderation | As a moderator, open `/admin/moderation`, approve or reject | Decision saved, author emailed, reject needs a note | H |
| TC-20 | Moderation gate | As a student, open `/admin/moderation` | Access denied | H |
| TC-21 | Portfolio | Open `/user/[username]` | Approved builds, verification counts, GitHub link | M |
| TC-22 | AI generate | As a signed-in user with no exact match, generate a custom project | AI blueprint renders with the "verify before powering on" badge | H |
| TC-23 | AI cache | Generate the same selection twice | Second request reuses the cached blueprint | M |
| TC-24 | Mentor chat | Open the mentor on a project, ask a wiring question | Grounded streaming answer; declines mains wiring and off-topic questions | H |
| TC-25 | Blueprint history | Open `/my-projects`, switch to "AI blueprints" | Past blueprints listed and survive logout and login | H |
| TC-26 | Pagination | On `/my-projects`, `/bookmarks`, `/admin/moderation` with many rows | Previous and Next move between pages, page count correct | H |
| TC-27 | Delete submission | Delete a non-approved submission | Confirm step, then removed; an approved one cannot be deleted | H |
| TC-28 | Delete blueprint | Delete one of your AI blueprints | Confirm step, then removed; not possible for others' blueprints | H |
| TC-29 | Settings | Edit name, username, GitHub URL, default code language, theme on `/settings` | Saved; username uniqueness and format enforced; theme applies | H |
| TC-30 | AI feedback (blueprint) | Rate a blueprint "Was this correct?" with a note | Stored; re-rating updates the same row | M |
| TC-31 | AI feedback (mentor) | Thumbs up or down on a mentor reply | Stored with the question and answer snapshot | M |
| TC-32 | Privacy page | Open `/privacy` | Explains stored data and what is sent to the AI model | M |
| TC-33 | Edge: zero required parts | Match a project whose required parts are all optional | No divide-by-zero, sensible match percent | H |
| TC-34 | Edge: multi-quantity BOM | Match a project needing 4x of a part | "Requires 4x" warning shows | M |
| TC-35 | Edge: session expiry | Let the session expire, then act | Clear "sign in again" message, no silent failure | M |

---

## 4. User and device testing protocol

Silent user testing with at least five target students on the live Vercel URL.
Silent means the facilitator watches without guiding. Each participant runs a
short scenario (find a project for parts they own, open the mentor, try to
generate a custom project) and the facilitator notes every hesitation and error.

Device and browser matrix:

| Dimension | Values |
| --- | --- |
| Mobile viewport | 360px width (small Android), plus one modern phone |
| Laptop viewport | 1280px and above |
| Browsers | Two of: Chrome, Firefox, Safari, Edge |
| Network | One session on a throttled connection (Fast 3G in dev tools) |

Record each participant and the fixes made:

| Participant | Device and browser | Task result | Issue found | Fix made |
| --- | --- | --- | --- | --- |
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |
| P4 | | | | |
| P5 | | | | |

---

## 5. Lighthouse targets

Target: Performance and Accessibility scores of 80 or higher on the main pages.

Pages to score: `/`, `/discover`, a curated `/projects/[slug]`, a native
`/projects/[slug]`, and `/my-projects`.

How to run against the live site:

```
npx lighthouse https://robocraft-gamma.vercel.app --only-categories=performance,accessibility --view
```

Or run against a local production build:

```
npm run build
npm start
npx lighthouse http://localhost:3000 --only-categories=performance,accessibility --view
```

Record the scores:

| Page | Performance | Accessibility | Notes |
| --- | --- | --- | --- |
| / | | | |
| /discover | | | |
| /projects/[curated] | | | |
| /projects/[native] | | | |
| /my-projects | | | |

---

## 6. Dependency audit (`npm audit`)

Last run: 15 December 2026. Result: 6 vulnerabilities (1 low, 4 high, 1 critical).

| Package | Severity | Advisory | Reaches production runtime? |
| --- | --- | --- | --- |
| cross-spawn | Critical | Command and argument injection on Windows | No. Used by CLI tooling, not by request handlers, and never with untrusted input |
| @prisma/config | High | Depends on vulnerable `effect` / `deepmerge-ts` | No. Prisma CLI config, used at build and migrate time only |
| deepmerge-ts | High | Stack exhaustion on recursive object graphs | No. Transitive under Prisma CLI |
| effect | High | ReDoS in `Schema.TemplateLiteral` compiled regex | No. Transitive under Prisma CLI |
| prisma | High | Depends on vulnerable `@prisma/config` | No. Prisma CLI, build and migrate time only |
| minimatch | Low | Proto key bypass in shared matcher cache | No. Transitive under `@typescript-eslint` |

Assessment: all six are in development and build-time transitive dependencies
(the Prisma CLI chain, ESLint tooling, and `cross-spawn`). None are in the
runtime path that serves requests on Vercel, and none process untrusted user
input, so none are exploitable in production as deployed.

Remediation:

- `npm audit fix` applies the non-breaking fix for `minimatch` safely.
- The Prisma chain (`effect`, `deepmerge-ts`, `@prisma/config`, `prisma`) is
  only resolved by upgrading the Prisma CLI to 7.x, which is a major breaking
  change. Evaluate that upgrade on its own branch with a full migration and test
  pass before applying; do not run `npm audit fix --force` blindly.
