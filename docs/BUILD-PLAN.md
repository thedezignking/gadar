# Gadar — Build plan

**V1 implementation draft · 16 December 2026** · [PRD](PRD.md) · [Sunroom](UI-FOUNDATIONS.md) · [Provider research](RESEARCH.md)

**Goal.** An organizer independently publishes and runs a real event. A guest can discover it, register for free or pay, retrieve an emailed QR ticket and check in. The organizer can explain registration, admission, sales and payout figures afterward.

## Starting point

| Area | Current evidence | Work remaining |
|---|---|---|
| Foundation | Next.js App Router, TypeScript, Tailwind, shadcn/Base UI and Phosphor. Sunroom lives at /design-system. | Staging, production settings, device and performance checks |
| Discovery | / uses 16 rolling demo listings from src/lib/events.ts. Search, filters, featured carousel, pagination and shareable previews exist. | Stable published records, real availability and editorial rules |
| Organizer and guest journeys | Account, publishing and ticket links currently explain preview limitations. | Replace notices as their destinations become usable. No account, booking, payment, mail or admission backend exists yet. |

## Delivery order

Keep existing phase IDs for cross-references. **Follow the rows below in order**, including the split between free and paid work. A checked box means the listed local work exists. Each remaining row is independently reviewable.

| Milestone | Phase IDs | Exit test |
|---|---|---|
| A · Public event page | 1, 5a | Open a shared listing directly, refresh and return to the filtered grid. |
| B · Organizer publishes | 2, 3, 4, 4b, 5 | A second organizer cannot edit the event. A signed-out guest finds it on the homepage. |
| C · Free booking | 6, 9, 4a | Register without an account, recover the same ticket and receive a venue update. |
| D · Free rehearsal | 10, 10a, 11 | An invited helper admits a guest once. The owner reconciles the list and export. |
| E · Paid booking | 7a, 7, 8, 8a, 10b | Prove charges, tickets, refunds and settlement records agree in test mode. Resolve live payment conditions separately. |
| F · Release and pilot | 12, 13 | Pass production readiness checks and document a real event against PRD section 13. |

**Start now in parallel with A.** Identify a pilot organizer and venue, request Paystack terms and prepare the Supabase, Resend and Vercel setup checklist. These decisions can take longer than a screen. A free rehearsal can proceed independently of paid approval. It cannot establish that paid V1 is ready.

### Approved V1 decisions

| Area | Approved choice |
|---|---|
| Backend | Supabase for Postgres, authentication and event artwork storage |
| Organizer sign-in | Email and password, or Google |
| Guest registration | Full name and email, no account required |
| Default currency | Nigerian naira (NGN), stored in whole kobo |
| Default timezone | West Africa Time (WAT), Africa/Lagos |
| Transactional email | Resend |
| Hosting | Vercel |
| Processing fees | Owner chooses per event whether to absorb fees or pass them on |
| Ticket recovery | Secure link sent to the booking email address |
| Attendee export | Owner-only CSV |

Keep the current frontend. Use separate development, staging and production credentials and data.

- Keep public reads separate from private organizer and guest records. Check ownership or event assignment on the server for every private action, including exports. Apply database access rules as a second boundary.
- Introduce a shared event reader for the homepage and detail page. Start with the demo adapter, then connect the database. Use stable IDs and stored dates for real listings. Preserve links in the existing /?event=… format and keep demo bookings disabled during development.
- Keep free and paid registration on one confirmation path. Commit capacity and booking state together. A confirmed booking issues one ticket per valid place. Retrying delivery reuses that ticket.
- Track outgoing messages and provider notifications with unique references, attempt status and a retry path. Never log ticket credentials or payment secrets. Use test recipients in staging.

### Proposed record transitions

| Record | Normal path | Exception to test |
|---|---|---|
| Event | Draft → published → ended | Postponed pauses sales. Cancelled blocks sales and scans and preserves history. |
| Booking | Free → confirmed, or paid → held → verified → confirmed | Expiry releases capacity once. A late successful charge must be reconciled before a ticket is issued. |
| Ticket | Issued → checked in | Invalidated tickets cannot enter. Concurrent scans must yield one admission. |
| Money | Verified sale → eligible → settled | Track holds, transfer failure, refund and dispute independently. A refund request is not proof of repayment. |

## Decisions by deadline

Question IDs refer to [PRD section 14](PRD.md#14-open-questions-and-stress-test). Only unresolved details appear below.

| Before | Decisions |
|---|---|
| A | No blocker. Use existing sample records and preserve the preview links. |
| B | Q3, Q4, Q10, Q11. Confirm retention, publication validation and demo rules. |
| C | Q3, Q5, Q8. Set quantity and duplicate rules, sender identity, delivery retries and recovery link expiry and reuse. |
| D | Q3, Q9, Q12. Agree staff invitation acceptance, lookup fields and export columns. |
| E | Q4–Q7, Q10, Q12. Decide hold expiry, late payments, rescheduling, dispute funding and reporting. |
| F | Q1, Q2. Confirm pilot host, fallback contact, venue connectivity and measurable device and speed targets. |

## B1 and B2 implementation status

The hosted connection is pending. [Supabase setup](SUPABASE.md) covers the migration, authentication configuration and acceptance checks. The in-memory database tests do not prove hosted isolation. Leave phases 2 and 3 unchecked until the hosted tests pass.

## Payment scope

Integrate Paystack only for V1. Keep Monnify as an alternative for future review. Do not build a second checkout or automatic failover.

Before accepting live payments, document Paystack’s terms for advance ticket sales, organizer subaccounts, settlement holds and recovery of refunds and chargebacks after payout (Q6–Q7). Test results alone cannot establish those terms. Free registrations remain independent of this work.

## User flows

### M1 · Publish

1. Create an organizer account or sign in and open the workspace.
2. Start an event, supply details and set ticket types, quantities and prices.
3. Publish and open the public page. Edit the event and compare both views.
4. Preview schedule or venue changes and verify guest emails and ticket validity. Test silent artwork edits, future-only pricing, paused sales on postponement and draft-only deletion.
5. Try incomplete details and an invalid schedule. Apply Q4 before treating either as publishable.

### M2 · Discover

1. Browse upcoming or featured events, search and narrow by category.
2. Open a result and compare its schedule, location, availability and cost.
3. Share the page and reopen it on another device.
4. Try a search with no results and a demo listing. Resolve empty states and demo actions under Q11.

### M3 · Book

1. Select an available type and enter the guest’s full name and email without signing in.
2. Complete free bookings without Paystack. For paid bookings, review any passed-on fee and the total before paying through Paystack.
3. Verify payment and compare the resulting registration with the organizer view.
4. Repeat with a failed payment, a closed browser and duplicate confirmation. Keep unverified bookings out of paid admissions. Resolve competing claims under Q5–Q7.

### M4 · Recover a ticket

1. Open the emailed ticket and display the QR ticket.
2. Close the session. Recover access through the agreed identity check and reopen the ticket.
3. Compare the ticket identity and current event details.
4. Simulate failed delivery and a request by the wrong person. Resolve Q3 and Q8 before release.

### M5 · Manage entry

1. Open the event workspace, inspect registrations and export the agreed fields.
2. Open check-in for that event, verify the QR and record admission.
3. Compare the attendance total with actual admissions, sales and payout information.
4. Try a different event's ticket, a repeated scan and a disconnected device. Require online confirmation for scans and manual lookup. Reject repeats with the original time and recheck uncertain results.
5. Invite a scanner for one event, then revoke access. Verify that staff cannot view finances, export lists or change events.
6. Verify owner and bank details in the workspace. Review automatic next-business-day settlement for eligible sales, including pre-event sales, and inspect holds.
7. Cancel a published event. Check that sales and entry stop, attendees receive email and each paid booking has a tracked refund outcome.

## Pages

Use the [PRD page map](PRD.md#10-pages) for the purpose of each proposed address.

| Journey | Addresses in order |
|---|---|
| M1 | /login or /signup → /dashboard → /dashboard/events/new → /dashboard/events/[event]/edit → /events/[event] |
| M2 | / → /events/[event] |
| M3 | /events/[event] → /events/[event]/register → /bookings/[booking] |
| M4 | /bookings/[booking] or /tickets → /tickets/[ticket] → /events/[event] |
| M5 | /dashboard → /dashboard/events/[event] → /dashboard/events/[event]/check-in → /dashboard/events/[event] |

## Data plan

Proposed minimum access boundaries for review under Q3. Required information appears below. Optional event fields await Q4. Only drafts may be deleted. Keep cancelled event and order history. Account retention awaits Q10. The last column identifies the decision each record needs before removal.

| Record | Required information | Owner and visibility | Deletion decision |
|---|---|---|---|
| Account | Organizer identity | Organizer only | Resolve linked events and outstanding payouts |
| Event | Owner, title, schedule, location, description, demo status | Organizer edits, public reads published details | Owner deletes drafts only |
| Ticket type | Event, label, capacity, price and currency for paid types | Organizer edits, visitors see published options | Preserve history for sold places |
| Registration | Event, type, full name, guest email, status | Attendee's own booking and event organizer | Decide what identifying details survive |
| Payment | Booking, fee amount and payer, amount in whole minor units, currency, Paystack transaction reference and verification result | Buyer sees own outcome, organizer sees event sales | Resolve retention for disputes |
| Payout | Verified owner, Paystack subaccount reference and bank reference, amount, currency, expected date, status and hold state | Organizer sees own proceeds | Resolve unsettled amounts |
| Ticket | Confirmed registration and unique QR reference | Holder displays, authorized checker verifies | Decide when entry rights end |
| Staff assignment | Event, staff identity and access status | Owner manages, staff see own assignment | Revoke access immediately |
| Refund | Payment, amount and outcome | Owner and affected buyer | Keep order history |
| Check-in | Event, operator, time and admitted ticket | Authorized checker records, organizer reviews | Decide correction and history rules |

Derive totals from these records. An export is a copy outside the application. Restrict its contents to the fields agreed in Q12.

## Implementation checklist

### A · Public event page

- [x] **1 · Local shell.** Sunroom and the discovery preview are running locally. Production deployment is pending.
- [x] **5a · Dedicated demo event pages.** Implemented /events/[event] with the existing artwork, demo label, description, schedule, location, price, availability and copy-link action. Reuse the current listing data and preserve filter history. Show a useful missing-event page. Keep paid and free demo actions unavailable.
  - **Local verification** — Confirmed Abuja grid → free event → refresh → filtered return, carousel navigation, legacy redirect, missing-event recovery, mobile VIP selection and expanded artwork. Checked calendar content and both 1200 × 630 preview image styles. Public social crawlers require deployment.
  - **Regression check** — Filter by Abuja, open a listing from the grid, copy its URL into a fresh browser, refresh and go back. Repeat from the carousel. Check an unknown ID and an old preview link. No demo path should collect guest details or money.

### B · Organizer publishes

- [ ] **2a · Staging and storage.** Configure Supabase, Resend and Vercel for development and staging, versioned schema changes, sample identities and isolated data. **Check** — Rebuild an empty test environment and see the same fixtures without touching live records.
- [ ] **2b · Access rules.** Protect accounts, drafts, artwork, bookings and staff assignments. **Check** — Two test owners can only access their own private data. A signed-out visitor cannot open a draft, even by URL.
- [ ] **3 · Organizer access.** Replace login and create-event notices with email and Google sign-in, return to intended action, workspace, empty state and sign-out. **Check** — Sign out and revisit the workspace. Retry an expired sign-in attempt.
- [ ] **4 · Draft editor.** Save event details and artwork, validate schedule and allow draft deletion. **Check** — Reopen a saved draft. Invalid input and a failed upload preserve valid edits.
- [ ] **4b · Ticket setup and publishing.** Configure types, quantities, NGN pricing and one fee choice per event. Publish free events first. Keep paid sales disabled until E. **Check** — Publish, edit and share. Confirm a guest sees current details and cannot delete the event.
- [ ] **5 · Live discovery.** *(Implemented in B7; hosted check pending.)* Connect both public views to published records. Preserve search, date and price filters, sorting, load more, no-results recovery and labelled demos. **Check** — Find the new listing without its link. Verify drafts stay hidden and sold-out tickets cannot be selected.

### C · Free booking and delivery

- [ ] **6a · Guest form.** *(Implemented; hosted check pending.)* Collect full name and email, show availability, confirm free registration and return a private receipt. **Check** — Complete the flow signed out without Paystack. Refresh the receipt without duplicating the guest.
- [ ] **6b · Inventory.** *(Implemented; hosted two-browser race pending.)* Enforce capacity and retry rules server-side. **Check** — Submit the last place from two browsers. Only one confirmation can succeed and the other guest sees recovery options.
- [ ] **9a · Ticket issuance.** Generate a unique QR reference for each confirmed place and queue the email. **Check** — Open the ticket on a phone. Simulate mail failure and resend without allocating another place.
- [ ] **9b · Recovery.** Replace My tickets with secure recovery links sent through Resend. **Check** — Recover the original ticket from another device. An unrelated visitor cannot read it or discover which addresses have bookings.
- [ ] **4a · Changes and cancellation.** Preview significant notifications, pause postponed sales and cancel free events. **Check** — A venue change updates the same ticket, artwork edits stay silent and cancellation prevents registration and entry.

### D · Run a free rehearsal

- [ ] **10 · Organizer records.** Add attendee search, owner-only CSV export and registration versus attendance counts. **Check** — Match known fixtures to the exported rows. A different owner cannot retrieve the export.
- [ ] **10a · Staff access.** Invite and revoke event-specific helpers. **Check** — A helper can open the assigned door view only. Revocation stops the next lookup or admission.
- [ ] **11a · Door tools.** Add online camera scanning and manual lookup. **Check** — On a phone, deny camera access and use lookup. Verify wrong-event, cancelled and already-used tickets give distinct feedback.
- [ ] **11b · Rehearsal.** Race two scanners and interrupt a response. **Check** — One entry is recorded, a repeat shows the original time and an uncertain result is rechecked before retry. Compare attendance with the export. Repeat the full flow with the pilot organizer.

### E · Paid events

- [ ] **7a · Organizer eligibility.** Connect Paystack test subaccounts, owner and bank verification and risk status. **Check** — Unverified organizers can host free events. A held sale is excluded from settled funds.
- [ ] **7 · Checkout.** Calculate totals on the server, save the fee choice and initialize a referenced test transaction. **Check** — Compare the same price under both fee choices. Reconcile the buyer total, processing fee and organizer proceeds with zero Gadar share.
- [ ] **8 · Verification and retries.** Verify provider notifications, amount, currency and booking reference server-side. Reuse C’s confirmation path. **Check** — Close the browser after payment, repeat a notification and test a mismatched amount. Verify exactly one ticket per confirmed place and no paid ticket for an unverified charge. Test late payment after a hold expires.
- [ ] **8a · Refunds.** Extend cancellation to track each repayment and failed attempt. **Check** — Simulate cancellation after settlement with no organizer funds. Confirm entry stops, guests are notified and unresolved money remains visible. Document the responsible party before live sales.
- [ ] **10b · Financial reporting.** Reconcile verified sales, processing fees, refunds, net proceeds, holds and expected versus actual settlement. **Check** — Trace individual bookings to a Paystack test report. Verify a staff login cannot see finances.

### F · Release and pilot

- [ ] **12a · Regression.** Run lint, type checking, production build and automated tests for permissions, pricing, inventory, payment retries and admission races. **Check** — Perform guest checkout and entry on real phones, check keyboard navigation, zoom and slow-network recovery. Record results.
- [ ] **12b · Release readiness.** Verify deployment, HTTPS, sender delivery, production configuration, backups, restore, monitoring and rollback. Assign responsibility for delivery failures and unresolved payments. **Check** — Rehearse a restore in staging and pause sales without losing existing tickets. Verify the payment conditions above before enabling live paid bookings.
- [ ] **13 · Real pilot.** Have the organizer independently publish, share and manage one real event. **Check** — Record host feedback, registrations, tickets, admissions, sales, refunds and exceptions against [PRD section 13](PRD.md#13-success-and-pilot-review). Keep simulated evidence separate. Record fixes and rerun affected checks before wider release.

## Handoff between sessions

Complete one unchecked item at a time. Record the changed routes, checks run, unresolved decisions and evidence before marking it complete. Keep the design system available at /design-system. When a business rule changes, update the PRD first.

## Later

Prioritize offline scanning after V1. Reserved seating, marketing automation, sponsorship management, native apps and enterprise features stay outside this plan.

## B3 · Organizer onboarding

Implemented the single-screen form at /onboarding, with full name, public organizer name, optional image and bio. Email is taken from authentication. The hosted save transaction and dashboard guards are wired. Local review uses an explicitly labelled tab preview until Supabase is configured.

Verified local preview submission and persistence on refresh, plus in-memory database validation, repeat submissions, membership creation and anonymous access rejection. Hosted completion, upload and return routing remain pending. B4 follows below.


## B4 · Organizer workspace

Built the responsive sidebar and mobile navigation, overview, Events list, account menu and a read-only Settings view. Upcoming and draft lists, event counts, search, status filtering, empty states and a draft deletion confirmation are implemented. Creation and management destinations explain their pending functionality until B5 and B6.

The regular /dashboard routes load the authenticated organizer and their event records. /preview/dashboard provides an independent, labelled sample workspace with new-organizer and populated states. Sample changes remain in component state and reset on refresh. When available, the onboarding preview supplies the sample organizer identity.

Build, TypeScript, lint, search, combined status filters, draft cancellation and mobile navigation were verified locally. Hosted record reads, private image access, sign-out and actual draft deletion remain pending integration checks. Profile editing, event editing and financial summaries are outside B4.


## B5 · Event creation

The single-page editor is available at /dashboard/events/new, with saved drafts at /dashboard/events/[id]/edit and a private preview route at /dashboard/events/[id]/preview. Local equivalents live under /preview/dashboard. Preview drafts and their artwork persist in IndexedDB and appear in the sample Events list.

Implemented artwork drop/upload, replacement, full-image or square framing, formatted descriptions, WAT and UTC schedules, in-person/online details, free/paid/mixed ticket types, optional sales windows, event-level fee preferences and public/unlisted visibility. Description formatting uses a toolbar with visible text markers and a rendered preview. Image framing preserves the uploaded original.

Autosave waits 900 ms after editing, displays failures with retry, guards unsaved navigation and checks revisions to detect changes in another tab. The hosted transaction saves event and ticket data together. Publishing remains unavailable until B6 and payment collection remains unavailable until E.

Verified local creation, ticket configuration, artwork recovery after refresh, workspace reopening, private preview and readiness feedback, including a mobile-width check. The database tests cover atomic rollback, stale revisions and organizer isolation. Apply the editor migration after the first two migrations before testing hosted saves. Hosted upload and save checks are pending.


## B6 · Event management and publishing

/dashboard/events/[id] shows status, artwork, schedule, owner actions (edit, private preview, view page, copy link), a readiness review grouped by editor section, ticket types and visibility. The events list labels published events with unapplied edits and links to their page. Local equivalents run under /preview/dashboard with /preview/events/[id].

Publishing is free-only: paid or mixed tickets block it in the interface, the server action and the database function until E. Migration 20261217212725_event_management.sql adds published_revision, a public artwork bucket and private.event_publications. publish_event revalidates the draft, ownership, future schedule, location, artwork and tickets, then stores a public snapshot. Edits to a published event are saved as staged changes and go live only when the owner applies them. event_page() serves the snapshot without editor JSON, online joining information or account data. Anonymous table reads of events and ticket_types are revoked. Unlisted pages are set to noindex. Share descriptions strip formatting markers.

Verified locally: lint, typecheck, production build, PGlite tests for publication, free-only rules, stale versions, staged edits, public projection and owner isolation, and a browser check of the unapplied-edits label, view link, local publication page and applying changes. API probes indicate the migration is applied on the hosted project. Hosted publishing, staged edits and signed-out page views are pending. Cancellation and postponement wait for attendee notifications (C 4a). Earlier public artwork files are not yet cleaned up after republishing.


## B7 · Live discovery

Migration 20261217214723_live_discovery.sql adds discover_events(), a security-definer projection of private.event_publications limited to published, public events that have not ended (up to 500, soonest first). It exposes the same snapshot fields as event_page() plus slug and first publication time, never editor JSON, online joining information or account data. Unlisted and ended events keep their direct pages.

The homepage fetches these on the server, maps them to discovery listings in WAT (src/lib/published-events.ts) and merges them with the labelled demo programme. Search, category, date, price, location, sorting, load more and no-results recovery apply to both. Real events carry no Demo label and use their public artwork and framing. Location matches a known city in the venue or address, otherwise the address's last part. "Newly added" orders real events by first publication, after which demos follow. The featured rail stays curated demos. If the live query fails, discovery shows demos with a notice. Published event pages return to discovery with the visitor's filters.

Verified locally: lint, typecheck, production build, PGlite tests for unlisted exclusion, staged visibility, private-field exclusion, signed-in parity and ended events, a mapping and filter check in Node, and a browser check of the fallback notice and filtered links. Pending: apply the migration on hosted, then publish a public event and find it without its link while signed out. Sold-out display depends on C capacity data; all published tickets are free and unsold until then.


## C 6a/6b · Free guest registration and capacity

Decisions (17 December 2026): up to 5 places per booking under one name and email, and one confirmed booking per email per event. QR tickets, email and recovery follow in 9a/9b.

Migration 20261217215929_guest_registration.sql adds ticket_types.issued with a check that it stays within quantity, and a registrations table. Organizers can read their own events' registrations through row-level security, but not the receipt hashes or request ids. register_free() validates the guest, ticket, sales window and event end, refuses repeat emails, and takes places with a conditional update that row-locks the ticket type, so concurrent bookings for the last places serialize. A request id from each form load makes retries return the same booking. Receipts open with a random token: its SHA-256 is stored, and the token sits in an HttpOnly cookie scoped to /bookings/[id]. ticket_availability() exposes remaining places and on-sale state only. discover_events() now reports sold-out events. publish_event() now syncs ticket types by editor ticket id, keeps sales windows and ids in the snapshot, and refuses removing a registered ticket type or shrinking it below booked places. A backfill re-keys any already-published events.

Pages: /events/[slug]/register (ticket choice with remaining places, 1–5 places, name and email), /bookings/[id] (receipt; another device sees a privacy notice), live availability and a Register button on published pages, Sold out in discovery, and a Registrations panel on event management.

Verified locally: lint, typecheck, production build, and PGlite tests for retries with receipt rotation, duplicate emails (case-insensitive), the place limit, exact sell-out, owner-only reads without secrets, other-owner isolation, ticket sync rules, sales windows, ended events and receipt privacy. Demo register links return to the demo page. PGlite runs one connection, so the two-browser race is argued from Postgres row locking rather than tested. Pending: apply this migration after B7's on hosted, then complete the flow signed out, refresh the receipt and race the last place.

## Hosted progress · 18 December 2026

All six migration versions through guest registration are now recorded on
hosted; discovery and registration SQL were applied in order. Hosted role-based
transaction tests passed free booking, retry reuse, receipt rotation, duplicate
email and capacity rejection, with all test writes rolled back. Browser
verification requires organizer sign-in; uploads, publishing, receipt refresh
and a simultaneous last-place race remain pending. See HOSTED-CONNECTION.md.

## C 9a/9b implementation · 18 December 2026

Implemented persistent per-place QR tickets, private ticket display, confirmation
mail outbox, Resend QR attachments, leased retries with provider idempotency,
and secure email recovery. My tickets now opens the recovery form. Links expire
in 24 hours, require a button POST and can be used once; recovery preserves ticket
IDs and allocation. Updated setup requirements are in SUPABASE.md.

Local evidence: database tests cover backfill/atomic issuance, ticket secrecy,
worker leases and retry identity, stale acknowledgement rejection, recovery
expiry/single use and throttling. Mocked transport checks cover PNG encoding,
attachments, stable provider payloads, failures and absent configuration. Hosted
migration application, Resend app credentials, scheduler and inbox/browser
acceptance are pending. Earlier hosted publishing/registration tests remain
paused at the user's request. Change notifications/cancellation remain C 4a.

## C 4a · Change notifications and cancellation · 18 December 2026

Implemented owner notification preview with old/new schedule and venue values,
recipient counts, automatic durable notice queueing on publication changes,
silent artwork/description edits, and owner-only cancellation/postponement with
confirmation. Cancelled/postponed pages retain their public notice; discovery,
registration and ticket presentation stop admission eligibility. Existing ticket
identities and history are retained. Paid cancellation is refused pending refunds.
Postponement currently pauses the event; rescheduling/resumption is not implemented.

Local lint, typecheck, production build, database and mocked transport tests pass.
Both ticket-delivery and lifecycle migrations are now applied to hosted and history
is aligned. Hosted role-based transactional acceptance passed publication,
registration, notification queueing, cancellation and recovery; real Storage,
browser races and inbox acceptance remain pending credentials and artwork. See
HOSTED-CONNECTION.md for the exact boundary. The eight-version hosted update
supersedes earlier migration-pending and tests-paused notes.

### Controlled app-email evidence · 18 December 2026

App credentials are now supplied privately. The authenticated local worker sent
four controlled messages to the organizer inbox through Resend: confirmation,
venue change, recovery and cancellation. All jobs were accepted once; worker
reruns sent zero. Actual artwork Storage uploads passed via the server client.
The unlisted test event is cancelled with its booking and two QR records retained.
Recovery single-use and identity tests passed transactionally. Provider delivery
status lookup was unauthorized, so inbox arrival/browser redemption is still
unverified. No deployed scheduler exists. See HOSTED-CONNECTION.md for boundaries.

## D 10 / 11a · Owner attendee operations · 18 December 2026

Implemented owner-only attendee search and 100-row cursor pagination, CSV export
without the earlier 200-booking UI limit, registration/place/admission counts,
and /dashboard/events/[id]/check-in. Door tools include camera QR decoding (local
jsQR), pasted QR contents, manual lookup/confirmation, original-time duplicate
feedback and same-request recheck after uncertain responses. Cameras stop after
detection, when navigating away or when opening manual admission. Online-only;
helpers/invitations and the full device/venue rehearsal remain pending.

Applied 20261218201043_attendee_checkin on hosted and aligned its tool-generated
version 20261218201357. Nine migrations are now recorded. Local database tests
cover owner isolation, QR credential secrecy, request retry identity, invalid,
wrong-event/closed rejection, duplicate calls and pagination beyond 200 rows.
CSV formula protection and an actual QR encoder/decoder roundtrip pass. Hosted
rolled-back role tests pass. Two concurrent hosted transactions for the isolated
race fixture returned admitted/duplicate with exactly one check-in. The fixture
was cancelled and test messages suppressed. Browser tests confirmed attendee
counts, search empty state, CSV download (two rows), and cancelled door controls.
Real phone camera scanning, permission-denied behavior, network-loss recheck and
two-device rehearsal remain outstanding. Do not mark all of D complete.

The user confirmed receipt of the earlier controlled emails. Record this as
user-reported inbox evidence; provider API delivery lookup remains unavailable.

## D 10a · Helper invitations · 18 December 2026

Implemented owner invite/revoke controls, leased and retryable invitation email,
verified-email acceptance and standalone helper /check-in routes that do not
require organizer onboarding. Accepted helper access is event-specific and is
checked under an assignment row lock on every lookup/admission. Helpers use a
minimal search reader; the owner attendee/export reader remains owner-only.
Re-inviting after revocation requires acceptance again. Seven-day invitations,
five-minute resend cooldown and 50-address event cap are documented in the PRD.

Applied 20261218203537_checkin_helpers on hosted and aligned the generated history
version 20261218204101. Ten migrations are now recorded. Local tests pass wrong
account, unverified/expired acceptance, event isolation, minimal response fields,
owner export denial, helper attribution, revocation and invite mail leasing.
Hosted role-based acceptance/admission/export-denial/revocation tests passed in
a rolled-back transaction. Lint, typecheck, QR/CSV tests, mocked mail tests and
production build pass. Browser checks confirmed the standalone empty assignments
view and restricted search/door layout using the existing owner session. Real
helper invitation inbox delivery, helper signup/acceptance in a separate browser
and physical camera/venue rehearsal remain pending. No real helper invitation
was sent and no persistent helper assignment was created during testing.
