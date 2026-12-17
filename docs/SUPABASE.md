# Gadar hosted setup

The gallery and discovery routes work without Supabase. No Docker or CLI is needed. Use a dedicated hosted project for staging and a separate project for production.

## Connect staging

1. Inspect the empty project's schema and apply [the B1 migration](../supabase/migrations/202612160001_organizers.sql) once in a transaction through the Supabase SQL editor or migration tooling. A failed statement rolls back the script. Keep version history. Check the security and performance advisors.
2. Configure the variables in [.env.example](../.env.example) in ignored .env.local or the deployment environment and restart Next.js. Use only the publishable key. Use the exact app origin for NEXT_PUBLIC_SITE_URL, including the port locally.
3. Enable email and password with email confirmation. Set an eight-character minimum or stronger and a 900-second email code lifetime. Set the confirmation and recovery email bodies from [confirmation](../supabase/templates/confirmation.html) and [recovery](../supabase/templates/recovery.html). The forms expect numeric codes, not the default email links. Configure Resend SMTP and a verified sender before external delivery.
4. Enable Google in Supabase with its own OAuth client. Register the Supabase provider callback in Google. Allow the app's exact /auth/callback URL in Supabase. Enable GOOGLE_AUTH_ENABLED only after configuration. Keep Google and SMTP secrets in the provider settings.
5. Verify with two dedicated test identities and controlled inboxes. Confirm signup and expired-code handling, email login, Google login, refresh, sign-out, recovery, wrong code, new password and denied access after logout. Check both /dashboard and /dashboard/events/new. These are protected checkpoints until onboarding and the editor ship.
6. Test private drafts and artwork access with separate organizer sessions. Confirm ordinary accounts cannot set featured or publish directly. Public listings must exclude unlisted events and private organizer data. Add direct-link reads and validated publication in B5–B7. Keep private online meeting credentials out of public location fields.

## Offline check

Run `npm run test:db`. This uses an ephemeral PostgreSQL engine with stand-ins for auth.uid(), auth.users and storage metadata. It checks SQL grants, row policies and record transitions. It does not exercise the hosted Auth, Storage or Data APIs.

## B3 organizer onboarding

Apply 202612170001_onboarding.sql after the B1 migration. It exposes a security-invoker transaction that validates and creates the profile, organizer and ownership together. It uses the signed-in user ID and serializes repeat submissions. The app requires a completed organizer before opening either dashboard route.

While environment variables are absent, /onboarding offers a labelled preview with sample details stored in sessionStorage for that tab. Photo previews use temporary object URLs and are not persisted. Production saves require authentication and never trust preview storage.

Chosen form limits are 160 characters per name, 500 characters for the optional bio and 2 MB for JPG, PNG or WebP artwork. Hosted checks remain pending for file upload, rollback on failure, retry, Google name prefill and return routing after completion.


## B5 editor migration

Apply 202612170002_event_editor.sql after the B1 and B3 migrations. It adds private editor JSON and a revision to each event and exposes save_event_draft as a security-invoker transaction. Only a draft owned by the current organizer can be saved. Version conflicts fail without changing the event or its ticket rows. Direct publication remains disallowed.

The editor uses the private gadar-artwork bucket and a 2 MB upload limit. Images are scoped beneath the signed-in user ID. Test upload, replacing and removing images, interrupted saves and concurrent tabs against staging before relying on hosted drafts. Local preview data uses IndexedDB and never calls hosted save APIs.
