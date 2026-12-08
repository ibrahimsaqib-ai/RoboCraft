# RoboCraft — Implementation Roadmap

A phased, build-ready roadmap based on [RoboCraft — Product Vision & Technical Specification.pdf](./RoboCraft%20—%20Product%20Vision%20&%20Technical%20Specification.pdf), incorporating schema refinements, matching-engine edge-case fixes, and free-tier infrastructure guardrails.

---

## Phase 0: Project Setup & Infrastructure Guardrails
**Goal:** Initialize the repository, local dev environment, and $0/month hosting pipeline without cold-start or storage traps.

- [x] **Initialize Monorepo / App:** Next.js (App Router) + TypeScript + Tailwind CSS + Lucide Icons.
  - *Decision:* Use **Next.js API Routes / Server Actions on Vercel (or Cloudflare Pages)** instead of Render's free tier to avoid 30–50s cold starts.
- [x] **Database & Storage Setup:** Provision Supabase Free Tier (PostgreSQL + Object Storage).
  - Configure client-side image compression and strict upload size limits (e.g., max 2–5 MB per schematic) to protect the 1 GB storage cap.
  - Note: Supabase free tier pauses after 7 days of inactivity; plan a lightweight health-check or upgrade path once traffic grows.
- [x] **ORM & Tooling:** Configure Prisma ORM (`DATABASE_URL`, `DIRECT_URL`), ESLint, Prettier, and environment variable templates (`.env.example`).

---

## Phase 1: Complete Data Model & Seed Data
**Goal:** Finalize a complete PostgreSQL schema (resolving spec gaps) and seed the Day-1 catalog.

- [x] **Complete Prisma Schema:**
  - `User`: Add unique `username` (required for `/user/[username]` portfolio routes) alongside `id`, `email`, `name`, `avatarUrl`, `role` (`STUDENT`, `MODERATOR`, `ADMIN`), `githubUrl`.
  - `Component`: `id`, `name`, `slug`, `category` (align `ComponentCategory` enum with the 6 UI trays or map `DRIVER` + `POWER` cleanly in UI), `aliases[]`, `equivalentGroup`, `isCommonPassive` (boolean, for optional "Basic Workbench" toggle).
  - `Project`: Full fields for both `CURATED` and `COMMUNITY` types — `id`, `title`, `slug`, `summary`, `coverImageUrl`, `difficulty`, `buildTime`, `domain`, `sourceType`, `status` (`PENDING`, `APPROVED`, `REJECTED`), `externalUrl` (for curated), `markdownGuide` (for native), `pinoutTable` (JSON), `schematicUrl`, `githubUrl`, `youtubeUrl`, `cadUrl`, `tags[]`, `rejectionReason`.
  - `ProjectComponent`: `id`, `projectId`, `componentId`, `quantity`, `isOptional`, `notes` (unique on `[projectId, componentId]`).
  - `BuildVerification` & `Bookmark`: Unique per `[userId, projectId]`.
  - `ComponentRequest`: Track user-submitted missing part requests (`id`, `userId`, `name`, `category`, `notes`, `status`).
- [x] **Database Migrations:** Run initial Prisma migration and verify indexes on `Project(status)`, `Component(equivalentGroup)`, and `ProjectComponent(projectId, componentId)`. *(Requires `.env` with Supabase `DATABASE_URL` & `DIRECT_URL`)*
- [x] **Seed Script (`prisma/seed.ts`):**
  - Seed canonical components across all 6 trays with `aliases[]` and conservative `equivalentGroup` mappings (avoiding unsafe 3.3V/5V or shield-incompatible groupings).
  - Seed **Starter Kit Presets** (e.g., *Arduino Uno Starter Kit*, *ESP32 IoT Kit*) so students can populate 20+ parts in one click.
  - Seed **40–60 curated starter projects** across Autonomous Robotics, IoT & Sensor Networks, and Home Automation & Security.

---

## Phase 2: Matching Engine & Search API
**Goal:** Build a fast, accurate component-first matching API with bug-free SQL scoring.

- [x] **Core Matching SQL / Query (`GET /api/projects/match`):**
  - Accept `componentIds[]`, optional `includeBasicPassives` flag, plus filters (`difficulty`, `buildTime`, `domain`, `sourceType`, `q` full-text search).
  - Expand `UserInventory` with `equivalentGroup` matches.
  - Exclude `isOptional = TRUE` from `total_required` and `matched_count`.
  - **Fix `NULL` sort edge case:** Use `ORDER BY match_percentage DESC NULLS LAST, missing_count ASC, build_verifications_count DESC`.
  - Return `matchedComponents[]`, `missingComponents[]` (including required `quantity` so UI can warn *"Requires 4x — verify you have enough"*), and `substituteMatches[]` (to render `"100% Match (via compatible substitute)"`).
- [x] **Component Catalog API (`GET /api/components`):**
  - Return canonical components grouped by tray, plus aliases for instant client-side or debounced autocomplete.
  - Return Starter Kit Presets (`GET /api/kits`).
- [x] **Project Detail API (`GET /api/projects/[slug]`):**
  - Return full project payload, BOM with component metadata, and `buildVerificationsCount`.

---

## Phase 3: Frontend — Inventory Builder & Discovery UI
**Goal:** Deliver the zero-login "SuperCook for hardware" search experience.

- [x] **Inventory Input & Category Drawer:**
  - Fast autocomplete search matching canonical names and `aliases[]` with instant chip/tag generation.
  - 6-tray categorized selection drawer (*Microcontrollers*, *Sensors*, *Motors & Actuators*, *Drivers & Power*, *Displays & Modules*, *Passive & Misc*).
  - **1-Click Starter Kit Presets** dropdown + **"I have basic passives (resistors, jumper wires, breadboard)"** toggle.
  - Persist selected inventory in `localStorage` (and URL query params for shareable searches).
- [x] **Match Results Feed:**
  - Two-tier visual grouping: **100% Match ("Ready to Build")** and **Partial Match ("Almost There")**.
  - Color-coded BOM pills: Green (owned), Blue/Teal (compatible substitute), Amber/Red (missing, showing count & quantity).
  - Contextual filter bar: Difficulty, Build Time (`Weekend`, `Weeks`, `Semester`), Domain, Source Type, and keyword search.

---

## Phase 4: Hybrid Project Detail Pages
**Goal:** Render clean, copyright-safe curated pages and rich native community project pages.

- [x] **Curated External Project View:**
  - Original concise summary, cover image, difficulty/build-time badges, interactive owned-vs-missing BOM checklist, and prominent `"View Full Guide on [Source Site]"` CTA. Zero scraped code or copied schematics.
- [x] **Native Community Project View:**
  - Standardized BOM table (with quantities, optional flags, and notes).
  - **Interactive Schematic Viewer** supporting PNG/JPG/SVG/PDF with client-side pan & zoom.
  - Structured **Pinout Wiring Table** and sanitized **Markdown Guide** renderer.
  - External links block (GitHub repo, YouTube demo, STL/CAD files).
  - `"I Built This"` verification button & counter (prompts login only if unauthenticated).

---

## Phase 5: Auth, Community Submissions, Portfolios & Moderation
**Goal:** Enable students to publish verified builds, save bookmarks, and build technical portfolios.

- [x] **Authentication (Optional for browsing):**
  - Supabase OAuth (GitHub & Google) with onboarding prompt to claim a unique `username` for portfolio URLs.
- [x] **Structured Project Submission Flow (`/submit`):**
  - Form enforcing canonical BOM selection (with quantities, optional toggle, notes), schematic upload to Supabase Storage, pinout table builder, and Markdown editor.
  - Inline **"Request Component Addition"** modal writing to `ComponentRequest`.
  - Client & server validation before entering `PENDING` status.
- [x] **Moderation Dashboard (`/admin/moderation`):**
  - Role-gated (`ADMIN` / `MODERATOR`) queue to review `PENDING` projects and `ComponentRequest` entries.
  - One-click Approve or Reject (with required feedback message returned to the author).
- [x] **Student Portfolio & Bookmarks (`/user/[username]`, `/bookmarks`):**
  - Public portfolio showcasing approved native builds, verification counts, and GitHub link—ready for resume/LinkedIn attachment.

---

## Phase 6: Pre-Launch QA & Seeding Verification
**Goal:** Validate core flows, performance, and mobile responsiveness before campus outreach.

- [x] Verify SQL matching accuracy across edge cases (0 required parts, substitute matches, multi-quantity BOMs, filters + search combined).
- [x] Test unauthenticated discovery flow end-to-end on mobile and desktop.
- [x] Audit all 40–60 seeded curated projects for valid source links, accurate BOMs, and zero broken images.
- [ ] Deploy production build and run smoke tests on auth, schematic upload, and moderation approval. *(Ready to deploy once `.env` is configured with Supabase & Vercel)*

---

## Phase 7: Brand Identity & Custom Logo System
**Goal:** Give RoboCraft a distinctive, engineering-grade visual identity aligned with robotics and embedded systems.

- [x] **Custom SVG Logo (`BrandLogo.tsx`):** Design a unique geometric RoboCraft mark combining robotics/circuit-node geometry with a clean, scalable SVG icon + wordmark replacing the generic icon.
- [x] **App Icons & Metadata:** Add matching custom SVG app icon / `favicon` (`src/app/icon.svg`) and consistent brand palette tokens across the navbar, landing page, and auth screens.

---

## Phase 8: Landing Page, Sign-Up / Login Flow & Guest Access Rules
**Goal:** Make `/` a welcoming entry point with clear onboarding for new and returning users while preserving guest discovery.

- [x] **Dedicated Landing Page (`/`):**
  - First-stop homepage showcasing RoboCraft's core value proposition (*Select Your Kit → Match Projects → Build with an AI Teacher*), visual workflow preview, and featured hardware domains.
  - Clear CTAs: **Create Free Account (`/signup`)**, **Sign In (`/login`)**, and **Explore Without Account (`/discover`)**.
- [x] **Dedicated Workbench Route (`/discover`):**
  - Move the split-screen Inventory Builder + Project Match Feed from `/` to `/discover` so users land on the product overview first and enter the workbench cleanly.
- [x] **First-Time Sign Up (`/signup`) & Returning Login (`/login`):** *(Verify end-to-end once Supabase is configured)*
  - Dedicated Sign Up flow for new users (GitHub/Google OAuth and Email/Password registration with unique `username` claim) alongside Login for returning users.
  - Auth-aware `Navbar` showing signed-in user handle/avatar, `/bookmarks`, `/user/[username]`, `/admin/moderation` (for moderators), and Sign Out.
- [x] **Guest vs. Authenticated Guardrails:**
  - *Guests* can browse `/discover`, load starter kits, match components, and read catalog project details without signing up.
  - *Authenticated Login Required* for custom AI project generation, using the AI Project Mentor chatbot, publishing projects (`/submit`), bookmarking, and `"I Built This"` verification.

---

## Phase 9: Rich Project Build Guidance (Voltage, Code, Schematics & Step-by-Step)
**Goal:** Ensure every native project page gives students everything required to wire, power, program, and test a build end-to-end.

- [x] **Power & Voltage Specifications:** Add structured `inputVoltage`, `logicLevel` (`3.3V` / `5V`), `powerSource`, and `safetyWarnings` fields to projects and display a dedicated **Power & Safety Card** on `/projects/[slug]`.
- [x] **Inline Code & Libraries Block:** Support `codeSnippet`, `codeLanguage` (Arduino C++ / MicroPython), and `requiredLibraries[]` with syntax formatting and a 1-click Copy button.
- [x] **Starter Schematics & Expanded Guides:** Add clean SVG wiring diagrams (`schematicUrl`) and full step-by-step instructions (*Wiring → Power Check → Upload Code → Calibration*) to native seed projects, plus wire the **Bookmark** toggle button on `/projects/[slug]`.

---

## Phase 10: Project Mentor AI Chatbot (Contextual Hardware Teacher)
**Goal:** Give students an interactive teacher inside every project page to walk them through wiring, voltage safety, code, and troubleshooting.

- [x] **Interactive Mentor Panel (`ProjectMentorChat.tsx`):**
  - Accessible on `/projects/[slug]` (slide-over drawer or side panel) and automatically grounded in the active project's BOM, pinout table, voltage specs, code, and build guide.
  - Includes beginner-friendly quick prompt chips (*"Explain the wiring step by step"*, *"What power supply & voltage do I need?"*, *"Walk me through the code"*, *"Help debug my circuit"*).
- [x] **Login Gate & Safe UX:** Prompts guests to sign in (`/login` or `/signup`) before starting a mentor chat session, with streaming/loading indicators and clear safety disclaimers.

---

## Phase 11: NVIDIA NIM API Integration (Custom Project Generator & AI Backend)
**Goal:** Power both runtime custom project generation (when no catalog match exists) and the AI Mentor chatbot using the NVIDIA API.

- [x] **Server-Side NVIDIA NIM Client (`src/lib/nvidia.ts`):**
  - Configure `NVIDIA_API_KEY` and `NVIDIA_MODEL` in `.env.example` using the OpenAI-compatible NVIDIA endpoint (`https://integrate.api.nvidia.com/v1/chat/completions`).
  - Keep all API keys strictly server-side with per-user rate limiting and canonical component validation (preventing prompt injection).
- [x] **Runtime Custom Project Generator (`POST /api/projects/generate`):**
  - On `/discover`, when a **logged-in user's** selected parts yield no exact match (or when they click *"Generate Custom Project with AI"*), hit the NVIDIA API using their exact canonical components and active filters.
  - Enforce a strict JSON output schema (`title`, `summary`, `difficulty`, `buildTime`, `domain`, `voltageSpecs`, `pinoutTable`, `codeSnippet`, `markdownGuide`, `safetyWarnings`) and render it natively in the project view + AI Mentor chat.
  - Cache generated blueprints by sorted `componentIds` hash to conserve API credits, clearly badged as **`AI-Generated Blueprint — verify wiring & voltage levels before powering on`**.
- [x] **Mentor Chatbot Endpoint (`POST /api/chat/mentor`):**
  - Connect Phase 10's `ProjectMentorChat` UI to the NVIDIA NIM API with the active project's full technical context.
