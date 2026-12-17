# LaunchStack landing-page facts (evidence brief)

Scope of audit: repo source, tests, docs, and GitHub issues #2–#7 (`gh issue view`) at `main` head `114042f`. Secret values were not read or quoted; only `.env.example` key names. Backend tests were counted, not re-run (suite needs the `launchstack_test` database; no builds run per instructions). Absence claims below state the search used. Note: `docs/` and `SPEC.md` are untracked (`git status` showed `?? docs/`, `?? SPEC.md`) — they are local documents, not committed repo truth.

## Verified claims

1. **Product purpose:** LaunchStack is a project-planning workspace modeling the path `Idea -> Planning -> Development -> Completion`, covering projects, members, phases, phase state, and aggregate progress (`README.md:3-7`).
2. **Projects CRUD:** Create, list, filter by `project_type`, read, update, and delete projects behind authentication (`backend/src/routes/projectRoutes.js:25-57`; `backend/src/controllers/projectController.js` — `createProject`, `getProjects`, `getProjectById`, `putProjectById`, `deleteProjectById`; documented in `README.md:256-267`).
3. **Project creation is transactional:** creating a project inserts the project and an `OWNER` membership for the creator in one transaction (`projectController.js:createProject`, `begin`/`commit`/`rollback`, lines 41-63).
4. **Members and roles:** roles are `OWNER` | `MEMBER` (`database/schema.sql:71`); members can be listed by members, added/removed by the owner only, and an owner cannot remove themselves (`projectRoutes.js:59-80`; `projectController.js:addMemberbyId`, `getProjectMembers`, `deleteMemberById` incl. lines 255-257).
5. **Phases CRUD:** Create/list phases per project, read/update/delete a phase, owner-only for create/update/delete, member-readable otherwise (`backend/src/routes/projectPhaseRoutes.js:24-63`; `backend/src/controllers/projectPhaseController.js`).
6. **Phase rules are enforced in code and schema:** statuses are only `NOT_STARTED` | `IN_PROGRESS` | `COMPLETED`; `NOT_STARTED` has no timestamps, `IN_PROGRESS` requires a start time and no finish time, `COMPLETED` requires finished >= started; positions unique per project and >= 1 (`database/schema.sql:24-51`; `backend/src/utils/phaseValidation.js:3-38`).
7. **Phase-based project statistics:** per-project total/completed/not-started/in-progress phase counts and a `work_done` percentage are computed from phase data (`projectController.js:getProjectStats`, lines 76-114; exposed at `GET /projects/stats`, `projectRoutes.js:34`).

### Tasks

8. **No backend Task API exists:** `backend/src/app.js:44-46` mounts only `/auth`, `/projects`, and phase routes; `database/schema.sql` defines only `projects`, `project_phases`, `users`, `project_members`; search of `backend/` for `taskValidation|taskAuthorization|/tasks|activities` returned no matches. The files `backend/src/utils/taskValidation.js` and `backend/src/middleware/taskAuthorization.js` do not exist.
9. **Tasks exist only as static frontend sample data:** `frontend/src/data/launchstack.ts:1` is headed `// UI placeholder only — wire to API later.` Task statuses (`Backlog|To do|In progress|In review|Done`) and priorities (`Low|Medium|High|Critical`) appear only as frontend types/sample rows (`launchstack.ts:10-17,40-48,161-191`), not as a backend lifecycle with transitions.

### Activity

10. **No backend Activity API exists:** no `activities` table in `database/schema.sql`, no activity route/controller in `backend/src/` (same search as claim 8), and no transactional activity writes. Activities exist only as static sample data (`frontend/src/data/launchstack.ts:62-69,209-218`). `SPEC.md:3` itself states tasks/activities "exist only as static frontend sample data."
11. **The tracked-events list is planned scope, not shipped behavior:** project created, member added, task created/assigned, task status changed, phase changed, plus a paginated `GET /activities`, are specified in `SPEC.md:44-47` and issue #5 — no code implements them (evidence per claim 10).

### Auth / Security

12. **Auth mechanism:** bcrypt password hashing (cost 10), JWT signed with `user_id` and 24h expiry, delivered in an http-only `token` cookie (`Path=/`, `Secure` in production, `SameSite=None` in production / `Lax` locally); register/login/logout/`/auth/me` endpoints (`backend/src/controllers/authController.js:35,79-83,93-113`; `backend/src/config/cookie.js:1-8`; `backend/src/routes/authRoutes.js:17-32`).
13. **Session verification:** authenticated requests verify the JWT, validate the `user_id` claim, and confirm the user still exists in the database (`backend/src/middleware/authMiddleware.js:4-51`).
14. **Dashboard route protection (local app):** `frontend/src/proxy.ts:38-70` reads the `token` cookie, validates it via `GET /auth/me`, redirects other users' dashboard ids to their own, and fails closed with 503 when the API is unavailable. Caveat in code: the `/auth/me` cache is per-instance for 30s (`proxy.ts:32`).
15. **Authorization:** owner-only operations return 403 for non-owners and member-only reads return 403 for non-members, for both projects and phases (phase checks resolve the phase's project first) (`backend/src/middleware/projectAuthorization.js:16-49`; `backend/src/middleware/projectPhasesAuthorization.js:7-75`).
16. **Hardening present:** Helmet headers, CORS origin allowlist from `ALLOWED_FRONTEND_ORIGINS` (backend refuses to start without it), Origin validation on state-changing requests, and rate limits (login 10/15 min per IP, register 5/hour per IP) (`backend/src/app.js:17,38-39`; `backend/src/config/cors.js:1-16`; `backend/src/middleware/limiter.js:1-18`; `README.md:289-296`).
17. **Production auth is NOT working today:** the Render-domain cookie is not visible to the Vercel-hosted frontend proxy, so authenticated production dashboard access is blocked and the proposed same-origin BFF "has not been implemented" (`README.md:351-357`; `ARCHITECTURE.md:24,30-32`; `PROGRESS.md:337`). There is no `frontend/src/middleware.ts` and no BFF forwarding code (search for `BFF` in `frontend/src/` returned no matches); `frontend/src/proxy.ts` is a route guard, not a BFF.
18. **Secrets are env-supplied in the current tree:** `.gitignore:3-5` ignores `.env` / `.env.*` except `.env.example`, and `git ls-files` returned no tracked `.env` files at audit time. `.env.example` lists key names only (`PORT`, `DB_*`, `JWT_SECRET`, `COOKIE_DOMAIN`, `ALLOWED_FRONTEND_ORIGINS`, `NEXT_PUBLIC_API_URL`).

### Stack

19. **Frontend:** Next.js 16.4.6 (App Router), React 19.3.0, TypeScript, Tailwind CSS 4.3.3, shadcn/ui-style components (44 files under `frontend/src/components/ui/`), `@base-ui/react` (`frontend/package.json:13,19,26-31,43-49`).
20. **Backend:** Node.js ESM, Express ^5.2.1, `pg`, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit` (`backend/package.json:20,26-35`; wiring in `backend/src/app.js`).
21. **Database:** PostgreSQL schema with PK/FK/unique/check constraints for the four tables in claim 8 (`database/schema.sql`); config accepts `DATABASE_URL` or individual `DB_*` values, `DATABASE_URL` taking precedence (`README.md:167-172`).
22. **Backend tests (counted, not re-run):** 7 test files in `backend/tests/` (`auth`, `config`, `errorHandler`, `middleware`, `projectPhases`, `projects`, `utils`) with 121 `test(` occurrences; `README.md:316` and `PROGRESS.md:299-301` record "121 passing, 0 failing" against `launchstack_test`.
23. **E2E tests (recorded result):** Playwright suite in `frontend/e2e/`; recorded result is 17 passing / 0 failing with Chromium (`README.md:325`; `PROGRESS.md:306`). Not wired into CI (`README.md:325`).
24. **Deployment targets (documented, no URLs in repo):** frontend on Vercel, backend on Render, PostgreSQL on Neon (`README.md:329-333`); "No production URLs are recorded in this repository" (`README.md:343`).

### Journey

25. **Locally wired journey:** Login → Dashboard → Project → Members → Phases runs on real API data through the frontend service layer (`frontend/src/lib/services/projectService.ts:20-68`, `projectPhaseService.ts`, `authService.ts`; `README.md:300-304`). `PROGRESS.md:193` rates this "Partial — works locally and in Playwright; blocked in production."
26. **The full journey does not yet run on real data:** Tasks and Activity sections are static sample data (`SPEC.md:3`; `README.md:369` "Some dashboard views use static sample data"), and the EW11 real-data dashboard plus EW14 real-time features (live board, presence, live feed) are explicitly future/out-of-scope work (`SPEC.md:48,50,63`; issue #2).
27. **UI refactor is pending:** issue #7 (T5 shadcn recapture per Figma, replace-then-increment, EW11 on real data) is OPEN and blocked on the Figma design; issues #2 and #7 are OPEN, while #3–#6 are CLOSED (see Contradictions for why "closed" does not mean shipped).

## Contradictions

- **Closed issues vs. missing code (load-bearing):** issues #3 (BFF auth fix), #4 (Task API), #5 (Activity API), and #6 (approval gate) are CLOSED, yet the BFF, Task API, and Activity API do not exist in code (claims 8, 10, 17), and every acceptance checkbox in #3–#6 is still unchecked (`[ ]`). Landing copy must follow code, not issue state.
- **Brief premise vs. current landing code:** the audit brief described pricing "$0/$8/$16", a "Maya K." testimonial, and phrases "works in minutes" / "no credit card". None of those strings exist in the current landing components (searched `frontend/src/components/landing/`). Actual current pricing is $0 / $19 per month ($15 annual) / $299 lifetime (`frontend/src/components/landing/pricing-section.tsx:10-63`), and the testimonials are 12 other invented names (`testimonials-section.tsx:20-105`). The brief was stale; the removal list below reflects the code as found.
- **Docs correctly contradict the spec's future tense:** `README.md`, `ARCHITECTURE.md`, and `PROGRESS.md` consistently state production auth is blocked and the BFF is pending (claim 17), while `SPEC.md` describes the BFF/Task/Activity build as the solution to implement. `SPEC.md` is a plan, not evidence of shipment.
- **Landing identity vs. product identity:** the landing is an unmodified ShadcnStore template — it says "About ShadcnStore" (`about-section.tsx:49`), links to `shadcnstore.com` and `github.com/shadcnstore/shadcn-dashboard-landing-template` throughout, and `frontend/package.json:2` is named `shadcn-dashboard-nextjs`. Its copy describes a component marketplace, not the LaunchStack workspace in claim 1.
- **Design tokens are documented, not implemented:** `docs/DESIGN-4.md` specifies hex tokens (`#2660A4`, `#EDF7F6`, `#F19953`, `#56351E`, lines 26-32), but `frontend/src/app/globals.css:57-94` uses neutral `oklch` values and none of those hexes appear in the file. Do not claim the DESIGN-4 theme is live.
- **Sample-data vocabulary vs. backend vocabulary:** frontend sample phases use `Planned | In progress | Completed` (`launchstack.ts:19`), while the backend/schema use `NOT_STARTED | IN_PROGRESS | COMPLETED` (claim 6). Sample statuses are not product API truth.
- **Minor config mismatch:** `.env.example:3` shows `PORT = 3000`, while the backend defaults to 8000 (`README.md:165`; `PROGRESS.md:17`). Irrelevant to landing copy; flagged so nobody copies the example value into claims.
- **E2E count basis differs:** docs record 17 passing E2E tests, while a raw `test(`/`it(` grep over `frontend/e2e/*.ts` at audit time returned 19 occurrences (setup/helper files included). Treat "17 passing" as the recorded result, not a re-verified count.

## Do not claim

- **Any pricing ($0/$19/$15/$299 today; "$0/$8/$16" per stale brief):** prices exist only as hardcoded template data in `pricing-section.tsx:10-63` (plus a template dashboard pricing page). Searched `backend/src/`, `backend/package.json`, and `database/schema.sql` for `stripe|checkout|subscription|price` — no matches. There is no billing, checkout, plan, or entitlement code anywhere in the backend.
- **"Free plan" / "Get Started Free" as a commercial offer:** `hero-section.tsx:58` says it, but with no pricing model (above) there is no free tier to promise.
- **Testimonials (all 12, and "Join thousands of developers"):** names, roles, quotes, and avatar-service images are hardcoded in `testimonials-section.tsx:20-105`, with the "thousands" claim at lines 120-122. No users/customers are evidenced anywhere in the repo. (No "Maya K." exists in current code.)
- **Customer logos / "Trusted by leading companies worldwide":** `logo-carousel.tsx:60-73,81` hardcodes Shopify, Netflix, Spotify, Airbnb, Dropbox, Stripe, Google, Apple, Meta, Tesla, Salesforce, GitHub. No evidence any of them use or endorse LaunchStack.
- **Usage statistics:** "500+ Components", "25K+ Downloads", "10K+ Developers", "4.9 Rating" (`stats-section.tsx:7-32`, repeated in `cta-section.tsx:26-31`). No analytics, download counter, or rating source exists in the repo.
- **Team bios:** `team-section.tsx:16-59` invents people and employers (e.g., "Former co-founder of TechFlow. Early staff at Microsoft and Google.", "Lead engineering teams at Stripe, Discord, and Meta Labs."). Nothing in the repo substantiates them.
- **Marketplace/template promises:** "Premium Template Collection" (`hero-section.tsx:28`), "Free & Premium Options", weekly updates (`features-section.tsx:27-39`; `faq-section.tsx:52-54`), Figma files/Discord/VIP support (`pricing-section.tsx:31-58`), MIT/commercial licensing terms (`faq-section.tsx:34-36`), priority support — all template copy with no corresponding LaunchStack offering, license file for the frontend (`frontend/package.json:4` is `"private": true`), or support operation. The backend package license is ISC (`backend/package.json:19`), which contradicts the FAQ's MIT claim.
- **Dead/demo CTAs:** "Watch Demo" and the hero play button link to `#` (`hero-section.tsx:66-70,110`); there is no demo video in the repo.
- **Blog/support/community claims:** invented blog posts with placeholder images (`blog-section.tsx:14-39`, `ui.shadcn.com/placeholder.svg`), Discord/GitHub-issues support promises (`faq-section.tsx:40-43`, `about-section.tsx:108-118` linking to the template's Discord/repo).
- **"Works in minutes" / "no credit card":** absent from current landing code, and unsupported in any case — no onboarding-timing evidence exists, and there is no billing system to require (or waive) a card.
- **Task management as a shipped feature:** no Task API (claim 8). Do not claim task creation, assignment, status lifecycle transitions, priorities, or due dates as product capabilities; they are sample data only.
- **Activity feed / audit trail as shipped:** no Activity API (claim 10). Do not claim tracked events, transactional audit writes, or a paginated activity history.
- **Real-time features (EW14):** live board, presence, live feed are out-of-scope future work owned by the user (`SPEC.md:63`; issue #2).
- **Production-ready authentication / "works in production":** explicitly blocked today (claim 17). Local/dev auth works; production cross-domain auth does not.
- **Uptime, integrations, mobile apps:** no uptime figures, third-party integrations, or mobile/desktop apps exist in the repo (landing/component search for uptime/iOS/Android/payment terms found only template copy). The "Mobile App v2" in `launchstack.ts:124-134` is a sample project name inside placeholder data, not a product.
- **Superlatives tied to the above** ("production-ready", "battle-tested", "enterprise-level", "trusted worldwide") wherever they repeat the removed claims (`about-section.tsx:30-32`, `testimonials-section.tsx:61,120-122`).

## Landing-safe copy blocks

**Headline:** LaunchStack — a project workspace for the path from idea to completion.

LaunchStack organizes work into projects with named members and ordered phases. Each phase moves through three states — Not started, In progress, and Completed — with enforced rules for its start and finish times and a unique position in the project. Project statistics are computed from phase data, so you can see how many phases are completed and what share of the project that represents.

Accounts use bcrypt password hashing and a JWT session cookie, with login and registration rate limits and sessions verified against the database on each authenticated request. Authorization is role-based: project owners manage members, phases, and project settings, while members can view their projects and phases. The stack is Next.js 16 with React 19 and TypeScript on the frontend, an Express 5 API, and PostgreSQL.

Current scope is projects, members, and phases. Task management, an activity history, real-time features, and production cross-domain sign-in are planned work and are not described here as shipped.

## Addendum — branch correction (2026-12-13, post-merge)

The audit above read `main` at `114042f`. `feature/launchstack-apis` (tip `09b602e`: auth BFF, Task API, Activity API, with tests) was then fast-forward merged into `main` and pushed (`main` now at `09b602e`). Claims 8, 10, and 17 are superseded for code on `main`: the BFF (`frontend/src/middleware.ts`), Task API (`backend/src/routes/taskRoutes.js`, lifecycle in `backend/src/utils/taskValidation.js`), and Activity API (transactional writes, paginated `GET /activities`) exist and are merged. Production auth still depends on env configuration (`ALLOWED_FRONTEND_ORIGINS`, `NEXT_PUBLIC_API_URL` on Render/Vercel) — mechanism may be described, production proof may not be claimed from this repo. Local backend test re-run on the merged tree could not complete (local `launchstack_test` Postgres not running; suite previously passed against Neon test DB in the T3 worktree — CI on `postgres:16` is the gate). All "Do not claim" items stand unchanged; the code landing (`frontend/src/components/landing/*`) still contains template pricing/testimonials/logos requiring separate code cleanup.
