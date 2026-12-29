# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Freelance developers and project managers who run team projects. The primary user is the team lead: they work with members (e.g., a 5-person team: lead plus members), assign tasks, and see all their projects, including projects where they are a member rather than lead. The job is to manage a project end to end through ordered phases — pre-development, development, deployment, post-deployment — with tasks inside each phase.

## Product Purpose

LaunchStack is a project-planning workspace for turning an idea into a visible delivery path: `Idea -> Planning -> Development -> Completion`. It models projects, project members, project phases, phase state, and aggregate progress, so a team can track a project completely from sign-in through dashboard, project, members, tasks, phases, and activity. Success means the dashboard and views are driven by real backend data, not static samples.

## Positioning

Like Jira but full-stack and simple — built for small freelance developer teams who find large tools overwhelming and hard to navigate. A team leader can see all projects they lead or belong to at a glance, without the noise of enterprise software.

## Operating Context

Web application. Frontend: Next.js 16 App Router (Vercel). Backend: Express 5 REST API (Render). Database: PostgreSQL (Neon). Local dev runs frontend on `localhost:3000` and API on `localhost:8000`. Authenticated flows use an http-only `token` cookie. Secrets (`JWT_SECRET`, `DATABASE_URL`, `NEXT_PUBLIC_API_TOKEN`) are environment-variable only and are not committed to git. Production authenticated access depends on `ALLOWED_FRONTEND_ORIGINS` and `NEXT_PUBLIC_API_URL` being configured on Render/Vercel.

## Capabilities and Constraints

Confirmed functionality: user registration, login, logout, current-user lookup (bcrypt password hashing, JWT session cookie); project create/list/filter/read/update/delete; project membership with OWNER/MEMBER roles (owner manages members, members can view); phase create/list/read/update/delete with enforced status rules (`NOT_STARTED | IN_PROGRESS | COMPLETED`) and phase-based project statistics.

Constraints: role-based authorization on every protected operation (owner-only create/update/delete, member-readable otherwise); state-changing requests require an allowed `Origin` header; rate limits on login/register; backend refuses to start without `ALLOWED_FRONTEND_ORIGINS`. Landing copy must not claim task management, activity history, or production-ready cross-domain sign-in as shipped (see docs/DESIGN.md and the repo "Do not claim" guidance); those are planned work.

## Brand Commitments

Name: LaunchStack. Visual identity is captured in `docs/DESIGN.md`: stone-neutral palette plus one cyan (`#3ba6f1` filled buttons, `#3398e1` / `#c1e1f7` highlight span), Roobert for display/headings at 400 weight, `#fafaf9` page background with `#ffffff` card surfaces, pill-shaped buttons, 1px `#e8e6e5` card borders, no gradients/glassmorphism/decorative washes, one mascot sticker per section. No committed secrets.

## Evidence on Hand

`README.md` (product purpose, MVP capabilities, stack, routes, deployment), `SPEC.md` (planned build: auth BFF, Task API, Activity API, UI recapture; out-of-scope items), `ARCHITECTURE.md` (staged Express-to-Next.js migration), `TEST_REPORT.md` (121 backend tests passing, 0 failing; 17 E2E passing), `docs/DESIGN.md` (design token and component map). `docs/` and `SPEC.md` are untracked local documents.

## Product Principles

- Simple to navigate, easy to see at a glance; avoid overwhelming enterprise complexity.
- Small freelance team focus (lead + members), not large-org scale.
- Full-stack: dashboard and views driven by real backend data.
- Role-based authorization on every protected operation; never rely on frontend route protection alone.
- Secrets never committed to git; environment variables only.
