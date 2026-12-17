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
