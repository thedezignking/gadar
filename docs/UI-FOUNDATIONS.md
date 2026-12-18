# Gadar UI foundations

**Direction 01 · Sunroom · Approved** · [Open the visual sample](UI-DIRECTIONS.html) · [Product requirements](PRD.md)

*Good things happen together.*

Give event artwork room to express the host’s personality. Use warm white space, dark text and a single orange action to make the next step easy to spot. Keep the same typography and controls in the organizer workspace, with tighter spacing for repeated rows.

## Colour

| Role | Value | Usage |
|---|---|---|
| Canvas | #FAF9F6 | Page background |
| Surface | #FFFFFF | Forms, ticket and list surfaces |
| Ink | #201D1B | Titles, body, amounts |
| Secondary | #655E59 | Dates, locations and hints |
| Action | #C53B16 | Primary button, underlined link, selected control |
| Action pressed | #A92F10 | Hover and press |
| Apricot | #FFBD71 | Artwork backgrounds and warm highlights |
| Plum | #542746 | Artwork details on apricot |
| Divider | #E6E1DC | Decorative separation only |
| Control edge | #897F77 | Input outlines on light surfaces |
| Success | #16704C | Verified payment or confirmed entry |
| Caution | #905300 | Pending, offline or already used |
| Error | #B42336 | Failed payment or invalid ticket |

Use white text on action fills. Calculated contrast is 5.24 to 1. Secondary text on canvas is 6.05 to 1. Pair all states with words and a distinct icon. Keep text outside unpredictable event artwork.

## Type

Use **Avenir Next** for headings and body with system sans-serif fallback. The offline sample uses locally available fonts. Check the naira sign, long names and numeric alignment with both primary and fallback fonts.

| Role | Desktop size / line height | Mobile | Weight |
|---|---|---|---|
| Discovery headline | 48 / 52 | 34 / 38 | 700 |
| Page title | 32 / 38 | 28 / 34 | 700 |
| Section title | 22 / 28 | 20 / 26 | 700 |
| Card title | 18 / 24 | 18 / 24 | 700 |
| Body and inputs | 16 / 24 | 16 / 24 | 400 |
| Buttons | 16 / 20 | 16 / 20 | 600 |
| Supporting text | 14 / 20 | 14 / 20 | 400 |

Values in pixels. Use sentence case and tabular numbers for sales and attendance. Write dates as “Sat, 20 Feb · 3:00 PM WAT” and prices as “₦5,000”. Label free entry “Free”.

## Layout and shape

- Space scale in pixels is 4, 8, 12, 16, 24, 32, 48, 64. Keep related labels 8 apart, controls 16 apart and sections 32–48 apart.
- Use 16 px phone gutters, 24 px tablet and 32 px desktop. Center content at 1200 px maximum. Keep checkout forms within 480 px.
- Discovery moves from one to two to three columns as space permits. Keep at least 280 px per card when using multiple columns. Allow event names to wrap. Use square previews and preserve the full supplied poster on the event page.
- Use 14 px corners for controls and artwork and 20 px for large panels. Reserve pills for filters and short statuses. Use dividers before shadows.
- Give buttons and inputs 48 px height minimum. Aim for 44 px touch areas on icon controls. Use a visible 3 px ink focus outline with a 3 px gap. Respect reduced motion.

## Iconography

Use [Phosphor](https://phosphoricons.com/) throughout Gadar, including icons inside shadcn/ui components. Replace any bundled icons from other families when adding components.

| Context | Weight | Size |
|---|---|---|
| Event metadata | Regular | 16 px |
| Buttons | Bold | 18 px |
| Navigation, inputs and dashboard actions | Regular | 20 px |
| Active navigation | Fill | 20 px |
| Feature illustrations | Duotone | 32–48 px |
| Empty states | Duotone | 48–64 px |

Inherit text colour for controls. Use Sunroom burnt orange for decorative duotone accents. Give icon-only buttons accessible names and hide decorative icons from screen readers. Keep visible text alongside check-in results.

## Component rules

| Component | Behaviour |
|---|---|
| Event card | Artwork, date, title, venue, starting price. One clear link. Show a persistent Demo label on sample listings. |
| Action | One primary choice per task. Use “Register for free”, “Pay ₦5,000” or “Publish event”. Show progress and prevent repeat submissions. |
| Form | Visible label, hint when needed, inline error with a correction. Preserve entered values on failure. |
| Checkout | Show face value, attendee-paid processing fee and final total before payment. Keep the guest email visible for correction. |
| Ticket | Keep the code on white with clear space. Show event, date, venue and ticket type. Keep it readable at phone width. |
| Check-in | Show a large result with text, icon and time. Distinguish “Already checked in” from “Invalid ticket”. On lost connection use “Entry unconfirmed” and offer “Check again”. |
| Organizer list | Align amounts right. On phones show key fields first and keep remaining details reachable. Keep financial controls out of staff views. |

## Review before implementation

Test at 320, 390, 768 and 1440 px with long titles, a missing poster, empty results, a slow payment and a repeated scan. Confirm keyboard order, visible focus, readable text at 200% zoom and no hidden totals. The logo and web font licensing remain open.

## Design refinement · 18 December 2026

Reference study: Eventbrite discovery and organizer navigation, Tix Africa
public discovery and organizer event lists, and Shotgun's consumer homepage.
Sources: https://www.eventbrite.com/d/nigeria--lagos/lagos/,
https://tix.africa/discover/all and https://shotgun.live/en.

Gadar keeps its Sunroom identity: unboxed discovery cards on canvas, white
surfaces for inputs and task panels, and event information outside posters.
Use the existing 48 px display and 22 px section scales instead of oversized
headings. Featured artwork is compact and landscape; general listings retain
square artwork. Navigation is neutral; account access uses an outline button
so the search action stays prominent. Primary controls remain at least 48 px;
secondary icon controls retain 44 px touch targets. Removed the repeated
organizer promotion and footer create action, search shadow and event-page
background wash. Demo labels and recovery directions remain necessary.

Validation: lint and TypeScript pass; desktop discovery reviewed in-browser.
Mobile and hosted transaction acceptance remain separate checks.

### Workspace refinement

Removed promotional overview/editor subtitles, the overview sharing promotion,
and duplicate create actions on empty event screens. Settings no longer promotes
creation in its heading. Retained save status, timezone behaviour, private-draft
and payment availability guidance. Artwork uses a neutral surface; on phones its
placeholder is landscape to bring the form into view sooner. Editor toolbar
controls have 44 px targets and mobile form text is 16 px. Empty panels and tabs
use tighter spacing; save/review actions share a two-column phone layout.

Browser evidence: sample workspace empty overview, populated event list and
editor checked at 320 px; editor opening checked at 390 px, including scrolled
location, tickets, visibility and save/review controls. Desktop overview and
editor also reviewed. These are layout checks, not hosted workflow acceptance.

### Uiland-informed surface pass

Applied Eventbrite organizer/ticket and Perk form/list references from the Uiland
study. Workspace chrome now sits on canvas; white marks active navigation,
event lists and a unified summary strip. Organizer identity is compact. The
editor uses one white form surface with task dividers, rather than separate
rounded panels for every section. Selected visibility uses a neutral surface.
Ticket recovery, receipt and QR pages have an explicit 560 px maximum column;
QR cards use white, clear code space and a separated reference footer. Recovery
and admission instructions are shorter; privacy and expiry guidance remain.
Palette values are unchanged. Reviewed populated/empty sample dashboard and
editor at 320 px and desktop, and recovery at 390 px. Active private QR tickets
still need visual verification with an authorized booking.
