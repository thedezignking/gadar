# Hosted connection

Gadar is connected locally to Supabase project `pnfmxthzjkujdzdofyml`
in Thedezignking's organization, region `eu-west-1`.

The URL and publishable key are in ignored `.env.local`. The local origin
is `http://localhost:3000`; the allowed authentication callback is
`http://localhost:3000/auth/callback`. Google sign-in remains disabled.

## Applied on December 17, 2026

The B1 organizers schema and B3 onboarding function were applied together
through the dashboard SQL editor. They were not applied through the CLI,
so the Supabase migration history does not yet record these files. Do not
reapply them blindly; reconcile migration history before using db push.

Verified six public tables with RLS, ten categories, private `gadar-artwork`
storage, and a security-invoker `complete_onboarding` function. Anonymous
API requests can read categories and public events but cannot read profiles.
The local login responds successfully and onboarding redirects signed-out
visitors to login.

The Security Advisor flagged the project's default `rls_auto_enable()` event
trigger helper as executable by application roles. Its definition was inspected
and EXECUTE was revoked from PUBLIC, anon, and authenticated. Both application
roles were verified to have no execution privilege afterward.

Email signup and confirmation are enabled. Passwords require at least eight
characters; email codes expire after 900 seconds. Email OTP length is set to
six digits in the hosted project's Email provider settings. Signup verification
and password recovery share a six-slot presentation backed by a single input,
with six-digit validation in both the browser and server action.

## Migration status check · 17 December 2026

Checked from the local machine with the publishable key only. There is no
Supabase CLI, psql or database password here, so the migration history table
was not read. Each conclusion rests on API responses for anonymous requests:

| Migration | Hosted evidence | Status |
|---|---|---|
| 202612160001_organizers | Ten categories readable; `gadar-artwork` absent from the public endpoint, as expected for a private bucket | Applied |
| 202612170001_onboarding | `complete_onboarding` hidden from anon, consistent with its grants | Applied (recorded above) |
| 202612170002_event_editor | Not directly observable as anon. Implied by the next row: the event management migration runs in one transaction and references `editor_draft`/`editor_revision` | Applied, inferred |
| 20261217212725_event_management | Anon is denied `events` and `ticket_types`; `event_page(p_slug)` is executable by anon and returns null for an unknown slug; public bucket `gadar-public` exists | Applied |

All four schema changes appear to be live. They were likely applied outside the
CLI as well, so expect `supabase migration list` to show no remote history.
Before any `db push`, read the history table and run `supabase migration repair --status applied`
for each version actually present. Confirm the editor columns and `publish_event`
with an authenticated session or the SQL editor.

## Email delivery and verification

Recovery now separates the email request, code verification, and password form.
Successful code verification creates a signed, HttpOnly permission bound to the
verified session's access token, expiring after ten minutes. Password changes
validate both this permission and the user with Supabase. Refresh preserves the
password step while the permission remains valid. A changed or refreshed session
requires verifying a fresh code.

Set server-only `AUTH_RECOVERY_SECRET` to a random secret of at least 32 characters
in every deployment. The local secret is generated in ignored `.env.local`.
Never expose this value with a NEXT_PUBLIC prefix.

Custom SMTP is enabled with Resend at `smtp.resend.com:465`, username `resend`,
and sender `Gadar <no-reply@thedezignking.com>`. The user entered the SMTP
credential directly into Supabase; it is not stored in the repository.
Both confirmation and recovery templates from `supabase/templates/` are saved
with numeric codes, under subjects "Your Gadar verification code" and
"Your Gadar password reset code".

Resend confirms signup email delivery and opening. The user reported completing
verification and signing in. A password recovery request through the local app
successfully reached `/reset-password`; Resend confirms the reset email was
delivered. Completing the password change and logging in with the new password
remain pending user entry. Onboarding saves and artwork uploads have not yet
been independently verified. Configure Google OAuth separately before enabling
it in the app.

For a deployed website, configure the same public environment variables in
its hosting environment, use its actual origin for NEXT_PUBLIC_SITE_URL, and
add its exact callback URL in Supabase.
