# Gadar — Product requirements document

> Version one helps an organizer in Nigeria run a real event from publication through check-in. Organizers publish events, people discover them, register for free or pay, receive a QR ticket and check in. Organizers can then compare registrations, sales and attendance. Reserved seating, advanced marketing and native apps can wait. Success means an organizer independently manages at least one real event through Gadar.

**Good things happen together.**

Working draft · 16 December 2026 · [Project brief](PROJECT-BRIEF.md) · [Build plan](BUILD-PLAN.md)

## 1. Summary

Gadar is a responsive website for organizing and attending events. It gives organizers one place to publish an event, collect registrations and verify entry. Attendees can find an event, understand the cost and access their ticket when they arrive.

## 2. Problem

Organizers struggle to keep promotion, registration, payments and entry in sync because the work can span several tools and incur extra fees. Attendees face friction when finding an event, paying or retrieving a ticket. The brief describes these problems without direct interviews. The pilot should establish what organizers use today and where they lose time.

## 3. Users and roles

| Person | What they need to do |
|---|---|
| Organizer | Create an account, publish and edit events, set ticket terms, monitor registrations and money, export attendee data and verify entry |
| Check-in staff | Accept event-specific access, scan and look up attendees. No editing, exports, financial data or staff management. |
| Visitor | Browse upcoming events, compare options and share an event page |
| Attendee | Register or buy, receive confirmation, recover a ticket, see event updates and present the QR code |

The initial market is Nigeria. The brief covers community leaders, workshop and conference hosts, student groups and independent organizers. V1 serves this broad audience. Organizers need accounts. Attendees can register for free or buy as guests and receive tickets by email without signing in.

## 4. Version one scope

| ID | Must-have | Why it matters |
|---|---|---|
| M1 | Create and publish | The organizer needs a reliable event page and control over ticket supply. |
| M2 | Discover and share | People need to find an event and decide whether to attend. |
| M3 | Register or purchase | The organizer needs a reliable record of who has secured a place. |
| M4 | Issue and retrieve tickets | Attendees need proof of entry even if they close the original confirmation. |
| M5 | Manage attendance and verify entry | The organizer needs to admit ticket holders and account for the outcome. |

### Outside V1

- Reserved seating requires seat-level availability beyond ticket quantities.
- Marketing automation and sponsorship management can wait until the basic event journey works.
- Native apps duplicate the initial web experience. Enterprise workflows extend beyond the first independent organizer.

## 5. User stories and acceptance criteria

### M1 · Publish an event

As an organizer, I want to describe an event and set ticket availability so people can book the right experience.

**Done when**

- I can open my workspace, create an event and enter its title, image, description, date, time, location and category.
- I can define ticket types, prices and quantities and see what is available.
- I can choose to absorb processing fees or pass them to attendees.
- I can publish, open the attendee-facing page and verify its details. After an edit I can see the revised information on that page.

### M2 · Find an event

As a visitor, I want to compare events and send someone the same event I found.

**Done when**

- I can browse upcoming and featured events, search, filter by category and open a matching result.
- The page shows what is happening, where, when, ticket options, costs and availability before I register.
- A shared link opens that event. I can distinguish a demonstration event from a real event in both the listing and the details.

### M3 · Secure a place

As an attendee, I want to choose an available ticket and know whether my registration succeeded.

**Done when**

- I can book without creating an account. I can see the ticket price, any processing charge I pay and the total before payment.
- A free registration ends in confirmation without a payment step or fee.
- For a paid ticket I can see the cost, pay and receive confirmation once payment is verified. An unverified payment cannot produce a valid paid ticket.
- The organizer can find the resulting registration and distinguish a free registration from a paid sale.

### M4 · Get back to a ticket

As an attendee, I want to retrieve my ticket after leaving the site so I can present it at the venue.

**Done when**

- A successful registration produces an email confirmation and an emailed digital ticket with its own QR code.
- I can close the confirmation, retrieve the same ticket and display it on my phone.
- I can identify the event and see updated event information before travelling.

### M5 · Run the door and review results

As an organizer, I want to verify tickets against my event and see who attended.

**Done when**

- I can review registrations, export attendee data and compare sales with payment and payout information.
- I can verify a QR ticket for this event, record admission and see attendance change. A ticket for a different event cannot count toward this event.
- After the event I can distinguish registrations from actual attendance and free entries from sales.

### M5 · Delegate entry and receive proceeds

As an owner, I want staff to run the door while I retain control of event finances.

**Done when**

- I can invite and revoke staff for one event. A revoked staff member cannot perform another lookup or admission.
- I can see gross sales, fees I cover, refunds, net proceeds, payout status and expected settlement date. Eligible proceeds can settle before the event.
- A test sale for a verified owner schedules automatic settlement for the next business day where supported. A held transaction shows its status and does not count as paid out.

## 6. Key journeys

1. **Host** — Open the workspace → create the event → configure tickets → publish → check the public page → share it. If publication fails, verify whether the event is public before sharing.
2. **Discover** — Browse or search → choose an event → check details and availability → select a ticket. If none are available, the event cannot accept another booking against that allocation.
3. **Book** — Enter full name and email as a guest → skip payment for free tickets or complete payment for paid tickets → receive confirmation. If payment is uncertain, verification remains outstanding.
4. **Attend** — Retrieve the ticket → check current details → present the QR code. Recovery must remain possible after the original browser session ends.
5. **Operate** — Open the event → review registrations → verify the ticket → record entry → review attendance and sales. An unsuccessful verification cannot count as an admission.

## 7. Data

These are the minimum relationships implied by the journeys. The [data plan](BUILD-PLAN.md#data-plan) maps them to access and deletion decisions.

| Record | Required information | Belongs to |
|---|---|---|
| Organizer account | Account identity | Organizer |
| Event | Organizer, event identity, description, schedule and location for publication, demo distinction | Organizer |
| Ticket type | Name, quantity, free or paid, price if paid | Event |
| Registration | Guest full name and email, ticket choice, confirmation state | Event and attendee |
| Payment | Registration reference, amount, currency, verification outcome | Paid booking |
| Payout information | Organizer, amount and status | Organizer |
| Ticket | Unique QR reference and confirmed registration | Attendee and event |
| Check-in | Ticket and admission record | Event |

Optional publication fields and retention rules remain open. Counts should be explainable from the underlying records.

## 8. Rules and edge cases

- **Cost.** Free events are free to create, publish and register for. Gadar charges no platform fee in V1. The organizer chooses per event whether processing fees reduce their proceeds or increase the attendee total. Record the applied choice and fee with each transaction.
- **Money.** Store amounts as whole numbers in the smallest currency unit, such as kobo for naira. Keep currency with the amount. Ticket price, money collected and organizer payout describe different amounts.
- **Availability.** A type's issued allocation must stay within its configured quantity. The timing of reservations during checkout is unresolved.
- **Verification.** Only a verified payment qualifies a paid booking for issue. Reopening a ticket must preserve its identity. Verification must match the event being checked.
- **Payouts.** Target automatic next-business-day settlement from eligible sales to verified organizers with verified bank accounts, including before the event. Monitor transactions, temporarily hold suspicious activity and request additional verification for high-risk events. Confirm provider capabilities before promising timing. Settlement and bank receipt may differ.
- **Changes.** Only owners may delete drafts. Published events can be cancelled. Preview and automatically email schedule and venue changes with old and new details. Preserve existing tickets. Description and artwork edits are silent. New prices apply to future purchases. Pause sales and notify guests on indefinite postponement.
- **Cancellation.** The owner cancels. Stop sales and admission, retain the notice and order history, email attendees and initiate and track refunds for paid bookings, including those already settled.
- **Entry.** Owners and assigned staff can scan or look up attendees online. Record staff identity and time. Admit once even under simultaneous requests. Show prior entry time on repeats. Distinguish invalid and wrong-event tickets. On connection loss show an unconfirmed result and recheck before retry. Offline scanning is deferred until after V1.
- **Demonstrations.** Label demo events clearly. The brief does not establish whether a demo accepts bookings.

### Milestone B decisions

Use one organizer profile per account initially. After authentication and onboarding, route organizers to /dashboard or their intended event editor. The single-page editor autosaves private drafts, supports basic rich text and allows preview before publication. Require artwork, title, category, description, start and end times, timezone, event format, location or online details, visibility and ticket settings to publish.

Support in-person and online events. Public events appear in discovery with manually curated featured listings. Unlisted events are accessible only by direct link. Support free, paid and mixed tickets with configurable sales windows. Paid sales stay disabled until Milestone E. Sold-out status follows remaining inventory. Only drafts may be deleted.

### Milestone C decisions

Free bookings take 1–5 places under one full name and email. Each email may hold one confirmed booking per event; a repeat attempt is refused without revealing the existing booking. Registration stays open while a ticket type is within its sales window and the event has not ended. A booking's receipt opens with a secret kept in the registering browser; recovery from another device arrives with emailed tickets (9a/9b).

## 9. Integrations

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

**Paystack is the sole payment provider for V1.** Monnify is the alternative if we revisit this decision. V1 excludes a second integration and automatic failover. Free registrations bypass Paystack.

Use Paystack subaccounts as the planned route for organizer proceeds with a zero Gadar share. Before live sales, confirm support for advance ticket sales, organizer verification, settlement timing and holds. Establish who funds post-settlement refunds and chargebacks, including when the organizer has no remaining balance. See [provider research](RESEARCH.md) for the evaluation criteria.

| Capability | What Gadar needs | Decision |
|---|---|---|
| Payments | Collect and verify payments, track refunds and reconcile organizer payouts | Paystack selected. Operational terms in Q6–Q7 |
| Ticket delivery and updates | Confirm registration, deliver access and communicate event changes | Q3, Q8 |
| Event images | Display the organizer's artwork in listings and on event pages | Q4 |
| QR verification | Read a ticket reference and verify admission for the selected event | Q9 |

AI assists planning, development, testing and documentation under human oversight. The brief calls for no attendee-facing AI feature.

## 10. Pages

Proposed addresses for planning. Each address represents a user task and can change during design.

| Address | Purpose | Story |
|---|---|---|
| / | Browse featured and upcoming events, search and filter | M2 |
| /events/[event] | Read, share, see updates and select tickets | M2–M4 |
| /events/[event]/register | Supply details and complete free or paid checkout | M3 |
| /bookings/[booking] | See booking and payment outcome, open issued tickets | M3–M4 |
| /tickets | Recover access | M4 |
| /tickets/[ticket] | Display ticket and QR code | M4 |
| /forgot-password and /reset-password | Request a code and set a new password | M1 |
| /onboarding | Complete organizer profile | M1 |
| /login or /signup | Create account or sign in | M1 |
| /dashboard | Find managed events, start another and verify payout details | M1, M5 |
| /dashboard/events/new | Enter details and configure ticket types | M1 |
| /dashboard/events/[event]/edit | Revise, publish, postpone, cancel or delete drafts | M1 |
| /dashboard/events/[event] | Manage staff, review registrations, export, see sales, payouts and attendance | M5 |
| /dashboard/events/[event]/check-in | Verify entry | M5 |

## 11. Look and feel

**Gadar · Good things happen together.** Keep the main action clear at each step. People should be able to tell whether they are choosing a ticket, waiting for payment confirmation or ready to enter. Give equally clear feedback when something fails. Use the brief's references, Eventbrite, Tix Africa and Luma, for context. Use [Sunroom, Direction 01](UI-FOUNDATIONS.md) for all three experiences. Use Phosphor for all interface icons.

## 12. Quality requirements

- **Responsive and accessible.** Complete the core journey on mobile and desktop. Check that people can read the price, understand field errors and show a QR ticket without losing essential content.
- **Reliable.** Compare what the attendee sees with the organizer's records after registration, payment and entry. Recheck after a refresh.
- **Private.** Public discovery requires event details only. Treat registrations, exports, tickets and payment information as private. Confirm the exact permissions before implementing access.
- **Performance.** No time targets have been agreed. Test the actual venue connection before relying on live verification.

## 13. Success and pilot review

The release test is at least one real event managed through Gadar. A demo alone cannot establish success.

| Evidence | Pass condition |
|---|---|
| Independent organizer walkthrough | Organizer creates, edits, publishes and manages the event without the builder operating it |
| Free and paid booking tests | Free registration works, paid confirmation follows verification and both yield retrievable tickets |
| Event-day observation | Valid tickets can be verified and attendance is visible to the host |
| Post-event review | Registrations, paid sales and admissions can each be traced to their own records |
| Device review | Core steps work on mobile and desktop |
| Development record | The team can explain how AI-assisted work was reviewed from planning through deployment |

If the real event is free, record the paid-path test separately. Do not claim live payment evidence from a simulation.

## 14. Open questions and stress test

**Planning assumptions.** Page addresses and phases are suggestions. See [competitor research](RESEARCH.md) for the rationale behind the approved operating rules in section 8. Each item below is TBD. Phase numbers refer to the earliest affected work, with later checks where relevant.

| ID | Decision or failure to resolve | Blocks |
|---|---|---|
| Q1 | Which organizer can we interview, what do they use today and what would they expect after a week? | Phase 13 pilot |
| Q2 | Which devices and performance targets should we test? | Phase 12 quality review |
| Q3 | How long do ticket links last and can they be reused? How do staff accept invitations? | Phases 9–11 |
| Q4 | Can dates be in the past? Can guests request refunds after rescheduling? What upload limits apply to event artwork? | Phase 4 |
| Q5 | ~~Can one buyer book several places or register twice?~~ Decided 17 Dec 2026 for free bookings: up to 5 places per booking under one name and email; one confirmed booking per email per event. Still open: when is the last paid place held, released or reassigned after timeout? What if payment arrives after release? | Phases 6–8 |
| Q6 | Can Paystack settle eligible pre-event sales to organizer subaccounts on the target schedule with zero Gadar commission? Confirm cutoffs, holidays, verification, hold release and failed settlements. What counts toward reported sales? | Phases 7, 7a and 10 |
| Q7 | What confirms payment? How are abandoned, delayed, duplicate or mismatched confirmations resolved? Under Paystack’s terms, who funds refunds and chargebacks after settlement if an organizer has insufficient funds? | Phases 7–8a |
| Q8 | What if delivery fails or contact information is wrong? | Phase 9 |
| Q9 | Which fields may staff use for manual lookup? | Phase 11 |
| Q10 | What are the account deletion, retention and restoration rules? Are processing fees refundable? | Phase 2 data rules, Phase 8 paid release |
| Q11 | Can a demo accept registration or money? What appears when there are no events or results? | Phase 5 |
| Q12 | Which columns belong in the attendee CSV? Which totals and payout details does the organizer need to reconcile? | Phase 10 |

### Scenarios to resolve before release

- **Last place.** Two buyers start payment with one ticket left. Limiting ticket issue alone leaves a possible second charge. Decide how the second buyer gets an answer and their money back.
- **Paid but no ticket.** A buyer closes the page after paying. The provider sends confirmation twice and the delivery channel fails. Test recovery without requiring another purchase or issuing extra tickets.
- **Entry.** Two devices present the same QR before either shows success. Verify one admission and one repeat warning. Reconcile a lost response before retrying.
- **Privacy.** A different organizer opens a copied export address. Check that the link alone cannot reveal the attendee list. Review what happens to past exports after deletion.
- **Discovery.** Verify that an event can be found through search and filters without a shared link. Check featured placement separately.

### Ticket delivery and recovery · 18 December 2026

Each confirmed place gets a persistent QR credential, including multiple places
under one booking. A confirmation email links to the tickets and attaches one QR
image per place. Recovery sends a single-use link valid for 24 hours; opening its
landing page does not consume it. The guest confirms opening on that device,
which receives a private 30-day ticket session. Redeeming a new link rotates the
booking access secret; earlier device sessions may require fresh recovery.
Recovery never creates additional places or replaces ticket identities. QR codes
are private bearer credentials. Admission verification remains milestone D.

Email requests have uniform responses, a five-minute address cooldown and a
source limit of ten per hour. Delivery failures keep confirmed places and retry
from a durable queue. Wrong contact information cannot be corrected anonymously;
the guest must contact the organizer pending a verified correction workflow.

### C 4a delivery detail · 18 December 2026

Before applying published edits, the owner sees changed schedule/venue values and
the number of booking emails to queue. All changes to start/end time, timezone,
format, venue or address notify confirmed bookings; description and artwork edits
stay silent. Cancellation is final, retains bookings and ticket identities, stops
registration and ticket admission eligibility, and leaves a public cancellation
notice. Postponement currently pauses registration/admission and notifies guests;
rescheduling/resumption remains unavailable. Paid cancellation awaits refunds.

### Attendee management and owner check-in · 18 December 2026

Owners can search by full name, email or ticket reference. Lists and CSV exports
contain one row per place: ticket ID, booking ID, name, email, ticket type, ordinal,
free/paid kind, booking status, registration time and admission time. Exports are
owner-only and protect spreadsheet cells from formula interpretation. Bookings,
confirmed places and actual admissions are shown as distinct counts.

Owner check-in supports camera QR decoding, pasted QR content and confirmed manual
admission from lookup. One QR admits one place. Admission requires online server
confirmation; invalid, wrong-event, inactive, closed and duplicate outcomes differ.
Duplicate scans show the original time. An uncertain response retains the same
request and must be rechecked before allowing entry. No offline admission is
queued. Helpers and event-specific invitations remain separate D 10a work; these
owner routes do not grant helper access.

### Helper invitations and access · 18 December 2026

Owners invite a helper by email for a current published event. Invitations expire
in seven days; a pending invitation can be resent after five minutes. An owner
can invite up to 50 distinct helper addresses per event. The helper signs in or
creates an account, verifies that same email address and explicitly accepts at
/check-in. No organizer profile is required. An invitation email is not an access
credential: acceptance checks the verified email stored in Supabase Auth. Accepted
access belongs to that account until revoked; the seven-day expiry applies only
to acceptance. Owners may re-invite revoked helpers, requiring acceptance again.

The helper workspace shows only assigned events, camera/pasted-QR check-in and
manual search by name, email or ticket reference. Search requires at least two
characters and returns 25 rows per page. It exposes only the information needed
for admission, excluding QR secrets, booking references, payment kind and
registration timestamps. Helpers cannot edit events, export attendees, view
finances or manage helpers. Each lookup and admission checks the live assignment;
revocation stops the next operation, including rechecking a previous admission.
An operation already holding the assignment lock completes before revocation.
