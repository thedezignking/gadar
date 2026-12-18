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

## Hosted verification · 18 December 2026

Connected Supabase tools confirmed the target project is ACTIVE_HEALTHY.
The editor and management migrations were recorded under versions
20261217213158 and 20261217213235; their stored SQL checksums exactly matched
the local files. Those history versions were aligned to 202612170002 and
20261217212725 without rerunning SQL. Foundation tables, RLS, buckets and the
onboarding function were inspected; missing history entries were recorded for
202612160001 and 202612170001. Onboarding was semantically consistent with the
local migration (its formatting differs).

Applied live_discovery, then guest_registration, from the repository SQL.
Aligned the tool-generated history versions to 20261217214723 and
20261217215929. All six local versions are now represented remotely.

Hosted SQL checks confirmed empty discovery and availability responses, null
for an unknown receipt, and no anonymous table-level SELECT privileges on
events, ticket_types or registrations. A rolled-back transaction used an
existing user claim with SET LOCAL ROLE authenticated for onboarding and draft
save, then SET LOCAL ROLE anon for registration. It passed booking creation,
retry reuse, receipt rotation, duplicate-email rejection and sold-out rejection;
the final count was one booking and one place. All fixture writes rolled back.
These are hosted database-role checks, not Auth/Data API or browser evidence.
The fixture publication was seeded directly; this does not verify publish_event.

Security advisor: private.event_publications has RLS and intentionally no direct
policies; leaked-password protection remains disabled. No settings changed.

Local app started at http://localhost:3000. Browser /dashboard redirected to
login. Organizer sign-in is needed before verifying real artwork upload,
save/reopen, revision conflict, publish, staged edits and signed-out browser
registration/receipt refresh. The simultaneous last-place race remains pending.

## C delivery and lifecycle · 18 December 2026, later verification

Applied ticket_delivery and event_notifications from the versioned SQL files.
The tooling recorded versions 20261218182608 and 20261218182624; these were
aligned to local versions 20261218181606 and 20261218182238. All eight versions
are now recorded remotely. No earlier schema changes were rerun.

`supabase/tests/hosted-lifecycle.sql` passed against hosted in one rolled-back
transaction: authenticated draft save and publication; anonymous free booking;
per-place ticket issuance; staged venue review; transactional change notification
queue; cancellation, retry idempotency and retained public notice; blocked new
registration; service-role queue claim and single-use recovery. Artwork was
metadata-only inside the transaction: this does not verify Storage blob upload.
All fixture records, notices and simulated provider acknowledgements rolled back.
No real mail was sent. API probes with the publishable key separately confirmed
public event/availability RPCs respond, unknown-event registration is closed, and
anonymous direct event/registration table reads are denied.

The signed-in browser can read the test draft's management page. It correctly
requires artwork before publishing. Real artwork upload, browser publishing,
receipt refresh, two-browser last-place race and email inbox/recovery delivery
still need completion. The existing draft was left unchanged by these checks.

Recovery and scheduler secrets were generated in ignored .env.local without
printing them. SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY and TICKET_EMAIL_FROM
were absent when checked; the user was asked to supply these privately. There
is still no deployed origin or hosted worker scheduler. Production hosting has
not been established. These gaps block live app email sending and inbox tests.

Security advisor reports intentional RLS-with-no-policy on the four private
operation tables and the existing leaked-password protection warning. No browser
table access was added and no Auth settings were changed.

## Controlled live mail verification · 18 December 2026

The user supplied the app credentials in ignored .env.local and explicitly
approved running the worker and controlled sends. Git confirms .env.local is
ignored by `.env*` and is not tracked. No credential values were displayed.

The local authenticated `/api/ticket-mail` endpoint returned 200 with configured
true. An initial empty run sent zero. A separate unlisted, clearly labelled test
event (`aec40e30-1704-402b-9062-db44d387efa8`) was created for the existing organizer.
Actual WebP bytes uploaded successfully to private and public Storage buckets via
the server client. Authenticated-role database save/publish then created the
publication; this was not a browser upload/publish test.

One two-place booking used the organizer account's email, selected server-side.
The real worker sent four messages through Resend: confirmation with two QR
attachments, venue-change notice, recovery mail and cancellation notice. Every
job is marked sent after one attempt with a provider reference. Repeated worker
runs returned sent zero. The controlled recovery test advanced only test mail
cooldown timestamps, then called queue_ticket_recovery; production limits were
unchanged. Recovery redemption, single-use enforcement and preservation of QR
identities were tested in a rolled-back transaction so the emailed links were
not consumed.

The test event was cancelled through the owner-only function; a repeated cancel
queued no duplicate. Its two QR records and booking history remain, public
availability returns an empty list, and it stays excluded from discovery. The
original draft is untouched. No unrelated recipients were used.

Resend send requests were accepted, but an email-status GET returned 401 with
the supplied key. Inbox arrival, opening links in another browser and scanning
attachments have not been independently confirmed. No delivery claim is made
from provider acceptance alone. A deployed periodic scheduler and production
host remain unconfigured. Real browser flows and concurrent last-place races
remain separate outstanding checks.

## Attendees and owner check-in · 18 December 2026

The user confirmed the controlled emails arrived (user-reported inbox evidence).
Applied attendee_checkin, then aligned tool version 20261218201357 to repository
20261218201043. private.checkins has RLS, no browser table access, a unique ticket
key, request ID and operator/timestamp record. Authenticated wrappers delegate to
private functions with explicit event-owner authorization. No service key is
used by attendee actions, CSV export or check-in.

The manual transaction in supabase/tests/hosted-attendees.sql passed attendee
counts, manual admission, retry recheck and duplicate rejection alongside earlier
lifecycle tests, then rolled back. A separate, unlisted race fixture
b82c88a9-e1bf-4e17-8cdd-141bb6876176 was created with a clearly labelled test booking
and suppressed mail jobs. Two concurrently issued hosted transactions on its one
ticket returned admitted and duplicate; a count assertion confirmed one check-in.
The fixture is now cancelled, with its test history retained and unsent mail
suppressed (attempts exhausted intentionally). No new emails were sent.

Browser checks used the original cancelled email fixture. Its editor JSON lacked
onlineInfo and ticket description/price defaults because the earlier fixture was
seeded through SQL; these test-only fields were filled so strict editor parsing
works. Its event/booking/ticket status was not changed. Attendees showed two places,
one booking, zero admissions; unknown search returned no results. The CSV downloaded
with two rows, expected headers and UTF-8 BOM. The cancelled door page disabled
scan, pasted-code submission and manual admission. Physical camera access was not
requested; device/venue and network-failure rehearsals remain pending.

The Security Advisor reports the intentional RLS/no-policy private tables and
the existing leaked-password warning. No new anonymous table grants or broader
account permissions were introduced. A production host and periodic mail scheduler
are still absent.

## Helper access · 18 December 2026

Applied checkin_helpers and aligned generated version 20261218204101 to local
20261218203537. Ten migrations now match the repository. private.checkin_helpers
has RLS and no direct application-role reads. Owner-only management is separate
from verified-email acceptance and the restricted door reader. Existing organizer
ownership policies and the owner attendee/export RPC were not widened. Admission
now permits a live accepted helper assignment and holds it FOR SHARE during the
operation, so revocation serializes against in-flight access.

supabase/tests/hosted-helpers.sql passed pending-access denial, verified helper
acceptance, minimal lookup, owner export denial, helper admission and revocation.
It uses a temporary Auth identity inside a transaction; all fixtures, invitations
and admissions rolled back. This is database-role evidence, not a new signup test.
The final hosted helper assignment count is zero; the earlier one check-in from
the isolated race test is unchanged. No helper email was sent during these tests.

Browser checks on /check-in confirmed standalone navigation and no organizer
onboarding requirement. The restricted door route and searched attendee fields
were inspected in the existing owner session: no export/edit/finance controls,
no full list without a search, and cancelled-event admission remains disabled.
This does not establish acceptance in a real helper session. Local tests additionally
cover email mismatch, expiry/unverified accounts, cross-event denial and mail
leases; mocked Resend tests verify invitation content and versioned idempotency.

The same protected /api/ticket-mail worker now drains up to five ticket messages
and five helper invitations per run. Owner invite actions also attempt one helper
message after responding. A deployed periodic scheduler remains unconfigured.
The advisor continues to report intentional RLS/no-policy private tables and the
existing leaked-password warning. No Auth security settings were changed.
