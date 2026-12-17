# Gadar

Good things happen together.

## Purpose

Build a responsive event management and ticketing platform, initially for Nigeria. V1 must let an organizer independently create and publish an event, let a guest register or pay without an account, deliver a retrievable QR ticket and verify admission. The release test is at least one real event, with registrations, attendance and money reconciled afterward.

## Read before working

- [PRD](docs/PRD.md) defines approved requirements.
- [Implementation plan](docs/BUILD-PLAN.md) defines delivery order and milestone notes. Some earlier checklist entries remain unchecked because hosted verification is outstanding.
- [UI foundations](docs/UI-FOUNDATIONS.md) define Sunroom.
- [Hosted connection](docs/HOSTED-CONNECTION.md) records actual Supabase setup and verification.
- [Supabase setup](docs/SUPABASE.md) covers migrations, email configuration and acceptance checks.
- [Provider research](docs/RESEARCH.md) explains the payment decision and pending terms.

Inspect the current code and these records before making changes. Read this file's Next.js guidance below before changing framework code. Check for newer user edits and preserve them.

## Approved product decisions

- Organizer authentication uses email and password plus Google. Google is approved but not configured yet.
- One organizer profile per account in the V1 interface. Account identity, public organizer identity and ownership are separate records.
- Guests supply full name and email. They do not need accounts.
- Default currency is NGN, stored as whole kobo. Default timezone is Africa/Lagos, WAT.
- Events can be in person or online, public or unlisted. Unlisted events must stay out of discovery.
- Creation uses a single-page editor, automatic draft saving, private preview and a readiness review.
- Publishing requires artwork, name, category, description, start and end times, timezone, format, location information, visibility and ticket configuration.
- Free, paid and mixed ticket types have quantities and optional sales windows. Processing-fee preference applies per event.
- Drafts alone may be deleted. Published event cancellation must preserve history and eventually notify attendees and process refunds.
- Featured events are manually curated.
- Paystack is the V1 provider. Keep Monnify as an alternative. Gadar's platform commission is zero. Organizers choose who covers processing fees.
- Target next-business-day settlement for eligible verified organizers, including before an event. Provider approval, holds, refunds and chargeback funding still need confirmation.
- Event owners control their events. Check-in helpers have restricted event-specific access. Online scanning rejects duplicate admissions and supports manual lookup. Offline scanning is deferred.

## Stack and visual identity

Next.js App Router, React, TypeScript, Tailwind v4, shadcn/ui with Base UI, and Phosphor icons. Supabase supplies Postgres, authentication and storage. Resend supplies transactional email. Vercel is the approved host; production deployment is not established here.

Use Sunroom throughout. Primary #C53B16, canvas #FAF9F6, ink #201D1B, apricot #FFBD71, plum #542746. Use the shared tokens in src/app/globals.css and components in src/components/ui. Typography is Avenir Next with a system fallback pending web licensing. Use Phosphor consistently, including within generated shadcn components.

## Current coverage · 17 December 2026

| Phase | Implemented | Remaining verification or scope |
|---|---|---|
| Foundations | Sunroom tokens, base components and /design-system | Final web font licensing |
| Discovery | Homepage, search, filters, featured carousel, pagination and labelled demo listings | See B7 |
| A | Dedicated event details, sharing, social cards, calendar downloads, related listings, mobile ticket preview and missing-event recovery | Public crawler verification after deployment |
| B1/B2 | Schema, access policies, email/Google auth paths, verification, password recovery, session handling and protected routes | See hosted notes for live evidence. Google is disabled. Full recovery completion and additional hosted tests remain pending. |
| B3 | Organizer onboarding, optional logo/bio, atomic identity/ownership save and completion guards | Hosted save/upload verification |
| B4 | Overview, event lists, search/status filters, read-only settings, account menu, responsive navigation and draft deletion confirmation | Hosted reads, private images and actual deletion need checks |
| B5 | Draft editor, artwork, formatted descriptions, schedules, location, tickets, fee preferences, visibility, autosave, version checks, readiness review and private preview | Hosted upload/save verification |
| B6 | Management route, status and unapplied-edit display, owner actions, readiness review, free-only publishing, staged edits on published events, public snapshot page at `/events/event-<id>` and unlisted noindex | Hosted publish, staged-edit and public-page checks. Cancellation/postponement wait for notifications (C 4a). Paid publishing waits for E |
| B7 | Homepage lists current public publications from discover_events() alongside labelled demos, with search, category, date, price, location, sorting, load more and filter-preserving back links. Featured rail stays curated demos | Apply 20261217214723_live_discovery.sql on hosted, then verify a published event appears signed out and unlisted/ended events do not |

B5 description formatting uses toolbar-inserted text markers and a safe React renderer. It is not a WYSIWYG editor. Artwork offers full-image or square framing while preserving the original.

## Current routes and code

- / is discovery. /events/[slug] serves published events (slug event-<id>, via the event_page snapshot) and otherwise demo detail pages. Legacy /?event= links redirect there.
- /login, /signup, /forgot-password, /reset-password and /auth/callback implement authentication.
- /onboarding handles organizer setup.
- /dashboard, /dashboard/events and /dashboard/settings form the connected workspace.
- /dashboard/events/new, /dashboard/events/[id]/edit and /dashboard/events/[id]/preview implement draft creation, editing and private preview. /dashboard/events/[id] is event management and publishing (src/components/editor/management.tsx, src/app/dashboard/manage-actions.ts).
- /preview/events/[id] shows a local publication from the sample workspace.
- /preview/dashboard and its event routes provide an explicitly labelled sample workspace independently of hosted credentials.
- Local event drafts and artwork persist in IndexedDB. The onboarding sample uses sessionStorage. Neither is evidence of a hosted save.
- src/components/editor and src/lib/editor contain editor UI, validation and local persistence.
- src/app/dashboard/editor-actions.ts contains hosted editor loading/saving. src/components/dashboard/data.ts loads private workspace records.
- src/lib/events.ts still supplies rolling demo listings. Real dates must come from stored event records.

## Next work

B6 is implemented and locally verified. Before treating connected creation and publishing as complete, verify B3–B6 against the hosted project and reconcile migration history.

1. With a signed-in hosted account, verify owner isolation, organizer completion, artwork upload, draft saving/reopening, revision conflicts, free publishing, staged edits on a published event and the public page signed out.
2. Apply the B7 discovery migration on hosted and verify live listings.
3. Then implement C guest registration, capacity enforcement, QR delivery/recovery and notifications.
4. Follow with D attendee operations/check-in, E Paystack and F production readiness and the real pilot.

Anonymous visitors can no longer read events or ticket_types directly. Public pages read the private.event_publications snapshot through event_page(), which excludes editor JSON, online joining information, private artwork paths and account data. Discovery uses discover_events(), a projection of the same snapshot limited to public, current publications. Do not restore table reads.

## Hosted state and migrations

Use hosted Supabase. The user explicitly requested no Docker for this project. Do not start a local Docker stack.

The connected project and local origin are recorded in docs/HOSTED-CONNECTION.md. As of 17 December 2026, API probes indicate all four migrations through 20261217212725_event_management.sql are applied (20261217214723_live_discovery.sql is not yet), most likely through the SQL editor without CLI history entries. Do not reapply them or assume db push is safe; repair the history first.

Inspect the target project before schema changes. Keep changes versioned in supabase/migrations. Enable row-level security and enforce ownership on private data. Never expose service-role credentials in browser code or derive authorization from editable user metadata.

Keep credentials in ignored environment files or provider settings. Do not print secrets or copy them into documentation. Do not change the user's configured origin or keys to make a preview work.

## Commands and evidence

- npm run dev starts Next.js. The current local origin is http://localhost:3000; confirm the running process and configured origin before testing.
- npm run lint checks application code.
- npm run typecheck checks TypeScript.
- npm run build creates the production build using Webpack. Development uses Turbopack.
- npm run test:db uses PGlite, an ephemeral in-memory Postgres engine, for migrations, policies, onboarding, atomic draft saves, rollback and revision checks.

Local tests passed through B7, including browser checks for draft recovery and artwork/ticket persistence. The database tests use stand-ins for Supabase auth and storage and do not verify hosted Auth, Storage or Data APIs. Keep local, hosted and user-reported evidence distinct.

## Working conventions

Preserve Sunroom, mobile usability, visible focus, accessible labels and reduced-motion support. Reuse the existing base components. Keep demo registration/payment unavailable and mark sample data visibly.

Build the requested phase. Keep future features clearly identified when they are unavailable. Do not report a hosted flow as complete because a local preview or build passes.

Update the PRD when product rules change, and the build plan when scope or completion evidence changes. Refresh the progress notes here when a milestone lands. CLAUDE.md imports this file; keep its short orientation consistent.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
