# Gadar project context

@AGENTS.md

Read AGENTS.md and the linked project documents before making changes. It holds the shared product decisions, design system, implementation status, commands and hosted setup constraints for all coding agents.

We are building Gadar, an event discovery, management and ticketing platform for Nigeria. The tagline is **Good things happen together.** V1 succeeds when an organizer independently runs a real event through publication, registration or purchase, emailed QR tickets and online check-in.

As of 17 December 2026, the Sunroom design system, demo discovery, event detail pages and B1–B7 implementation are in place. B5 includes the autosaving draft editor and private previews; B6 adds event management and free-only publishing to a public snapshot page; B7 lists current public publications on the homepage. Hosted validation is incomplete, and registration, ticket delivery, check-in and payments remain ahead.

Apply the B7 discovery migration on hosted and check B3–B7 there. The next implementation is C guest registration. Check docs/HOSTED-CONNECTION.md and migration status before advancing the hosted integration. Use hosted Supabase and respect the user's no-Docker preference. Sample workspace routes under /preview/dashboard stay available for UI review.

Keep detailed status in AGENTS.md and docs/BUILD-PLAN.md so future sessions do not confuse preview behavior with production readiness.
