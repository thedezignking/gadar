# Gadar project context

@AGENTS.md

Read AGENTS.md and the linked project documents before making changes. It holds the shared product decisions, design system, implementation status, commands and hosted setup constraints for all coding agents.

We are building Gadar, an event discovery, management and ticketing platform for Nigeria. The tagline is **Good things happen together.** V1 succeeds when an organizer independently runs a real event through publication, registration or purchase, emailed QR tickets and online check-in.

As of 18 December 2026, Sunroom, discovery, organizer creation/publishing and free registration are implemented. All six migrations through guest registration are recorded on hosted. C 9a/9b now adds persistent per-place QR tickets, confirmation email jobs and secure ticket recovery locally. C 4a adds change notices and cancellation/postponement pause. Both migrations are now applied on hosted, with role-based transactional tests passing. App credentials are configured and controlled mail sends were accepted by Resend. Server-client artwork uploads passed; a deployed scheduler, browser races and inbox delivery remain pending. D owner attendee search/export and online QR/manual admission are now implemented and hosted, with exactly-one admission verified by concurrent transactions. Helper invitations, verified-email acceptance and event-specific restricted access are implemented and hosted. A real helper-session walkthrough and physical device rehearsal remain pending; E payments remain ahead.

Check docs/HOSTED-CONNECTION.md and docs/SUPABASE.md before hosted changes. Use hosted Supabase and respect the user's no-Docker preference. Sample workspace routes under /preview/dashboard remain available for UI review.

Keep detailed status in AGENTS.md and docs/BUILD-PLAN.md so future sessions do not confuse preview behavior with production readiness.
