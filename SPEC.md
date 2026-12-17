## Problem Statement

LaunchStack's authentication breaks in production: the Express backend on Render sets an http-only `token` cookie on its own domain, while the Next.js frontend on Vercel cannot read it across domains, so a logged-in user is never forwarded past the sign-in page to the dashboard. Committed secrets (`JWT_SECRET`, `DATABASE_URL` with Neon credentials, `NEXT_PUBLIC_API_TOKEN` — a live JWT) are tracked in git. Separately, the backend has no Task API and no Activity API: tasks and activities exist only as static frontend sample data ("UI placeholder only — wire to API later"), so the primary user journey (Login → Dashboard → Project → Members → Tasks → Phases → Activity) cannot flow through real backend data. The UI recapture (shadcn only) is deferred until after your Figma design is ready.

## Solution

Fix authentication with a same-origin Next.js BFF that forwards `/auth` to the Express backend and keeps the `token` cookie on the Vercel domain, stripping all committed secrets from git into environment variables. Then build a Task API (tasks table + migration, CRUD, status-transition validation, authorization rules) and an Activity API (activities table/event model, transactional writes alongside the recorded action, paginated activity endpoint) backed by your existing Neon project via Neon CLI. After your approval of both APIs, recapture the whole UI in shadcn per your Figma design, replacing the existing UI then incrementing, driven by real backend data for the EW11 dashboard. Search filter and task management are out of scope for this build — you handle those yourself. EW14 real-time (live board, presence, feed) is also out of scope — you handle that yourself.

## User Stories

1. As a user, I want to sign up and sign in, so that I can access my dashboard.
2. As a user, I want my sign-in to work in production on Vercel, so that the app forwards me to the dashboard after authentication.
3. As a user, I want no secrets committed to git, so that the codebase is safe to share.
4. As a project member, I want to create a task, so that work can be tracked.
5. As a project member, I want to read a task's details, so that I know its status, priority, assignee, and due date.
6. As a project member, I want to edit a task, so that I can correct or update its fields.
7. As a project member, I want to delete a task, so that I can remove work that is no longer needed.
8. As a project member, I want to transition a task's status through the lifecycle, so that progress is visible.
9. As a project member, I want a task to be assigned to a member, so that ownership is clear.
10. As a system, I want to reject invalid status transitions with deliberate errors, so that the task lifecycle cannot be corrupted.
11. As a system, I want to enforce authorization rules on create, assign, move, and delete, so that only permitted actors can change a task.
12. As a user, I want every tracked action to write an activity record in the same transaction, so that the audit trail is complete and consistent.
13. As a user, I want to view paginated project activity history, so that I can see what happened and when.
14. As a user, I want activity tied to meaningful events (project created, member added, task created and assigned, task status changed, phase changed), so that the feed reflects real work.
15. As a user, I want activity records to persist in the database, so that history is not lost.
16. As a user, I want activity to be impossible to write without the action it records, so that the audit trail is trustworthy.
17. As a user, I want the dashboard to show total, completed, in-progress, and pending task counts from real backend data, so that statistics are accurate.
18. As a user, I want the dashboard to show overdue tasks and status distribution from real data, so that I can triage work.
19. As a user, I want the dashboard to show phase progress and project statistics from real data, so that I can see project health.
20. As a user, I want the dashboard to show recent activity and project progress from real data, so that I am informed at a glance.
21. As a user, I want the primary journey Login → Dashboard → Project → Members → Tasks → Phases → Activity to work end to end with real backend data, so that I can manage a project completely.
22. As a user, I want the UI recaptured in shadcn per my Figma design, replacing the existing UI then incrementing, so that the app matches the intended design.
23. As a user, I want search filter and task management left untouched, so that my own work on those is preserved.
24. As a user, I want EW14 real-time features left untouched, so that I can implement them myself.

## Implementation Decisions

- Authentication mechanism: custom JWT in http-only cookie, unchanged mechanism; fixed via same-origin Next.js BFF forwarding `/auth` to Express.
- Cookie domain: corrected for cross-domain (Vercel frontend / Express backend) and local dev.
- Secrets: `JWT_SECRET`, `DATABASE_URL`, `NEXT_PUBLIC_API_TOKEN` removed from git history and working tree; supplied via environment variables only.
- Database: existing Neon project accessed via Neon CLI; schema changes appended to `database/schema.sql`; no new migration adapter.
- Task schema: `tasks` table (id, project_id, title, status, priority, assignee_id, due_date, created_at, updated_at) with constraints.
- Task API: CRUD endpoints under `/tasks` (or `/projects/:projectId/tasks`), status-transition validation, authorization rules (create/assign/move/delete), deliberate errors for invalid transitions.
- Activity schema: `activities` table/event model (actor, action, target type/id, metadata, timestamp) with pagination.
- Activity writes: transactional — activity record written in the same database transaction as the action it records.
- Tracked activity events: project created, member added, task created and assigned, task status changed, phase changed.
- Activity endpoint: paginated `GET /activities` (scoped to project).
- EW11 dashboard statistics: derived from real backend data via aggregation queries, not hardcoded.
- UI recapture: shadcn only, deferred until your Figma design is available; replace existing UI then increment.
- Out of scope: search filter, task management (yours), EW14 real-time (yours).

## Testing Decisions

- Test external behavior only (HTTP status, response body, side effects in the database), not implementation details.
- Backend tests: existing `backend/tests/` pattern using `node:test` + `supertest`; 121 currently passing.
- New tests for: auth BFF cookie handling, task CRUD, status-transition validation, authorization, activity transactional writes, activity pagination.
- Test database: provisioned by you in Neon when needed; tell me when ready and I'll write/run against it.
- CI: backend tests + frontend lint/TS/build already run.

## Out of Scope

- Search filter and task management (your own work — do not touch).
- EW14 real-time use case: live task board, presence, live activity feed (your own work — do not touch).
- UI recapture implementation until your Figma design is ready (spec covers it as a future phase).
- Any migration adapter beyond `database/schema.sql` + Neon CLI.
- Refresh tokens, token revocation/rotation.

## Further Notes

- The spec is one build with ordered phases: (1) auth fix, (2) Task API + Activity API, (3) your approval, (4) UI refactor after Figma.
- Domain terms: user, project, project_member, project_phase, task, activity. `ProjectRole` = OWNER | MEMBER. `TaskStatus` = Backlog | To do | In progress | In review | Done. `TaskPriority` = Low | Medium | High | Critical.
- Issue tracker: GitHub (`gh` CLI). Label `ready-for-agent` applied to this spec issue.
