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

## C 9a/9b · Tickets, delivery and recovery

Apply `20261218181606_ticket_delivery.sql` after guest registration. It atomically
issues one persistent ticket per confirmed place and creates a private mail job.
Existing confirmed registrations are backfilled once. Private ticket and outbox
tables have RLS and no browser table grants. Service-only RPCs expose bounded
queue operations; the existing receipt capability remains the ticket reader.

Server-only configuration is listed in `.env.example`: `SUPABASE_SERVICE_ROLE_KEY`,
`RESEND_API_KEY`, `TICKET_EMAIL_FROM`, `TICKET_RECOVERY_SECRET` (random, at least
32 characters), and `CRON_SECRET`. Keep these in ignored environment files or
provider settings. Supabase SMTP configuration does not supply an app Resend key.
Use the existing actual `NEXT_PUBLIC_SITE_URL`; do not change it for a preview.

A scheduler must call `GET /api/ticket-mail` with `Authorization: Bearer <CRON_SECRET>`
every five minutes. No deployment or scheduler was created here. Each call handles
up to ten jobs. Booking confirmation also makes a best-effort single-job attempt
after returning the receipt. Durable jobs survive process termination. Leases last
five minutes, failures retry up to eight attempts within the link's 24-hour life,
and a stable Resend idempotency key and frozen payload protect provider retries.
A fresh recovery request can queue a new message after the five-minute cooldown.
Jobs store provider acceptance, not proof of inbox delivery; delivery webhooks and
an operator queue UI are future operational work. Do not log outbox tokens, QR
payloads, email bodies or provider responses. Use controlled recipients in staging.

`/tickets` always gives the same success response for known, unknown and throttled
addresses. Requests are throttled to ten per source per hour and one mailing per
address every five minutes. On Vercel the source is the injected
`x-vercel-forwarded-for`, stored only as an HMAC. Other hosts use a conservative
shared limit until a trusted source-header adapter is supplied. Recovery links
require a button POST (GET/email scanners do not consume them), expire in 24 hours,
and are single use. Redemption rotates the receipt capability and creates a
30-day HttpOnly ticket cookie. Older receipt/ticket sessions may need recovery
after another device redeems a link. QR ticket identities never change. Each QR
attachment represents one place; possession of the QR conveys that place's entry
credential. D will implement online admission and duplicate rejection.

Run `npm run test:db` and `npm run test:tickets` before applying. Hosted acceptance
is deferred: register 1–5 places, compare ticket IDs after retry/recovery, verify
controlled inbox delivery/attachments, expire and reuse links, check another
browser's lack of access, and interrupt a worker between provider acceptance and
acknowledgement. Ensure a scheduled retry does not issue places or duplicate mail.

## C 4a · Lifecycle notifications

`20261218182238_event_notifications.sql` follows ticket_delivery; both are now
applied on the connected hosted project. Notification preview uses the owner-only
review_event_change RPC. Publishing queues notices transactionally when the public
snapshot's schedule, timezone, format, venue or address changes. Artwork,
description, ticket and visibility-only edits do not notify. One email goes to each
confirmed booking; QR identities remain unchanged. Notification jobs reuse the
same leased worker and provider idempotency path as ticket emails, without QR
attachments. The queue records provider acceptance, not delivery to the inbox.

stop_event validates owner, revision and status, locks the event and serializes
against registration's shared event lock. Repeating cancellation does not queue
another notice. Cancelled and postponed event pages are retained with notices;
discovery and new registration exclude them. QR pages mark them inactive. Paid
cancellations are blocked until refund processing exists. Postponement is a pause;
a reviewed rescheduling/resumption workflow remains future scope.

The manual hosted transaction in tests/hosted-lifecycle.sql rolls back all fixture
writes and must be reviewed before use. It verifies database-role behavior, not
Auth sign-in, real Storage upload or email delivery. App credentials and a hosted
scheduler still need configuration as described above.

## D · Attendees and check-in

20261218201043_attendee_checkin.sql is applied on hosted. public.attendee_page
returns bounded, cursor-paginated ticket rows only after event-owner verification;
QR secrets are excluded. public.admit_ticket validates the same owner, locks the
event against cancellation and serializes on the ticket. private.checkins enforces
one entry per ticket and unique request references. A retried request returns its
original admission, while another request returns duplicate with the first time.
Only published, not-ended events and confirmed bookings admit new places. Manual
admission is an owner operation and does not require exposing a QR credential.

The CSV route uses the signed-in session and owner RPC for every page, streams
all rows, disables caching and neutralizes formula-leading cells. Downloaded CSVs
contain guest personal data and remain outside app access controls after export.

Run test:db and test:attendees. Hosted role acceptance is in
supabase/tests/hosted-attendees.sql (all fixtures roll back). Real camera scanning
requires a secure origin (localhost for development or deployed HTTPS), permission
and a phone/device rehearsal. There is no offline admission or staff invitation
flow yet. Recheck uncertain requests before admitting; never treat a cached row or
an offline QR decode as successful entry.

## D 10a · Helpers

20261218203537_checkin_helpers is applied. Invitations/assignments are private,
separate from organizer_members (which remains owner-only). manage_helpers checks
event ownership; my_checkin_events checks auth.users.email and email_confirmed_at,
not editable metadata or a caller-supplied email. Invitation links lead to
/check-in and carry no bearer credential. Acceptance binds the verified account.
Session refresh and sign-in return destinations include the helper routes.

lock_checkin_access validates owner or accepted helper, holding the helper row
FOR SHARE while lookup/admission executes. Owner revocation updates the row and
stops subsequent calls, including same-request rechecks. door_attendees requires
a two-character search, limits pages to 25, and excludes owner-only fields. CSV
continues to call owner-only attendee_page. No helper table grants were added.

Helper invitation delivery uses the existing server-only Resend configuration,
claim_helper_mail/finish_helper_mail leases, bounded retries and a versioned
provider idempotency key. Re-invites reset delivery state after the cooldown;
stale acknowledgements cannot modify a new version. The worker skips invitations
for closed events and expired/revoked/accepted rows. A fresh acceptance does not
require the provider to deliver first: the verified invitee may find pending
invitations directly at /check-in. Confirm controlled inbox delivery and a real
helper signup/acceptance/revocation walkthrough before the venue rehearsal.
