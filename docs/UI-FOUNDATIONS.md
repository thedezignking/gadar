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
| Action | #CC4418 | The one primary button per screen, underlined links and the logo mark. Never selection, hover or decoration |
| Action pressed | #AF3712 | Hover and press |
| Apricot | #FFBD71 | Artwork backgrounds and warm highlights |
| Plum | #542746 | Artwork details on apricot, decorative icons and category labels |
| Divider | #E6E1DC | Decorative separation only |
| Control edge | #897F77 | Input outlines on light surfaces |
| Success | #16704C | Verified payment or confirmed entry |
| Caution | #905300 | Pending, offline or already used |
| Error | #B42336 | Failed payment, invalid ticket, destructive confirmation. Not lifecycle states such as Cancelled |

Use white text on action fills. Calculated contrast is 4.76 to 1; action text on canvas is 4.53 to 1. Do not place action-coloured text on the muted surface (#F4F1EC, 4.23 to 1). Secondary text on canvas is 6.05 to 1. Pair all states with words and a distinct icon. Keep text outside unpredictable event artwork.

## Type

Use **Avenir Next** for headings and body with system sans-serif fallback. The offline sample uses locally available fonts. Check the naira sign, long names and numeric alignment with both primary and fallback fonts.

| Role | Desktop size / line height | Mobile | Weight |
|---|---|---|---|
| Discovery headline | 48 / 52 | 34 / 38 | 700 |
| Page title | 32 / 38 | 28 / 34 | 700 |
| Section title | 22 / 28 | 20 / 26 | 700 |
| Card title | 18 / 24 | 18 / 24 | 700 |
| Body and inputs | 16 / 24 | 16 / 24 | 400 |
| Buttons | 15 / 20 (lg 17 / 24, sm 14 / 20) | 15 / 20 | 600 |
| Supporting text | 14 / 20 | 14 / 20 | 400 |

Values in pixels. Use sentence case and tabular numbers for sales and attendance. Write dates as “Sat, 20 Feb · 3:00 PM WAT” and prices as “₦5,000”. Label free entry “Free”.

## Layout and shape

- Space scale in pixels is 4, 8, 12, 16, 24, 32, 48, 64. Keep related labels 8 apart, controls 16 apart and sections 32–48 apart.
- Use 16 px phone gutters, 24 px tablet and 32 px desktop. Center content at 1200 px maximum. Keep checkout forms within 480 px.
- Discovery moves from one to two to three columns as space permits. Keep at least 280 px per card when using multiple columns. Allow event names to wrap. Use square previews and preserve the full supplied poster on the event page.
- Buttons, chips, search fields, segmented controls and icon buttons are pills. Form fields keep 14 px corners; artwork and cards 14–20 px. Use dividers before shadows.
- Give buttons 44 px touch height minimum (52 px for the main ticket action) and inputs 48 px. Aim for 44 px touch areas on icon controls. Use a visible 3 px ink focus outline with a 3 px gap. Respect reduced motion.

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

Inherit text colour for controls. Use plum for decorative duotone accents; burnt orange is reserved for actions. Give icon-only buttons accessible names and hide decorative icons from screen readers. Keep visible text alongside check-in results.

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

### Shared empty state · 18 December 2026

Restored the original first-run empty state: the ticket-on-arch illustration at
200 × 110, a borderless filled panel (canvas on white, muted on canvas pages), a 26 px heading and the copy "Your first event
starts here." / "Add the details, choose your tickets and bring your people
together." An earlier refinement had shrunk it to 128 px, removed the card and
replaced the copy. The component now lives in `src/components/ui/empty-state.tsx`
(`EmptyState`, `EventIllustration`) with styles in `globals.css`, so routes that
do not load the dashboard stylesheet can use it.

Use the illustration for a first-run page, and a Phosphor duotone icon
(48–64 px) for filtered or secondary states. Use `inset` inside an existing white
panel or list so it does not draw a second card. Applied to the workspace
overview and Events list (first-run and filtered), owner and door attendee lists
(no guests yet vs. no search match), the helper management panel and the
helper's /check-in assignments page.

Browser evidence: sample workspace first-run at desktop and 320 px, filtered
Events search at desktop. Attendee, helper and assignment empty states need a
signed-in hosted session and were checked by lint and typecheck only.

### Logo · 18 December 2026

Replaced the twelve-petal sunburst. It read as a generic flower or sun, blurred
at small sizes, resembled another AI brand's terracotta burst and had no link to
events. The new mark is a solid arched doorway with the sun rising through its
threshold, cut out of its base: the Sunroom arch, a place people walk through
together. It is one
single-colour shape that holds at 16 px (`public/gadar.svg`), with a red tile
favicon at `src/app/icon.svg`.

The lockup keeps colour in the mark only. "Gadar" is ink, semibold, 24 px (22 px
on small screens) with -0.03em tracking, replacing the red 29 px bold. This
matches how comparable brands (Tix Africa, Eventbrite, Partiful, DICE, Paystack,
Flutterwave) leave the name neutral. Rejected studies: a ticket-notched arch
(read as a bust or keyhole), twin arches (read as an "M") and a door with a sun
dot (read as a doorknob). An outlined-door variant was also studied; the user
chose the solid doorway. The ticket footer's large wordmark uses the same mark
(primary on ink) through `DoorMark` in site-footer.tsx.

### Primary colour nudge · 18 December 2026

Action moved from #C53B16 to #CC4418 (pressed #A92F10 to #AF3712) at the user's
request. It is slightly brighter and less brown, on the same hue. Competitor
oranges measured at Tix Africa #FC6435 and Eventbrite #F05537 fail 4.5 to 1 for
white text (3.0 and 3.5). #CC4418 is the brightest step that keeps white text
and action text on canvas at AA. Updated tokens, logo, favicon, demo artwork,
social preview and the Supabase auth email templates in the repository. The
hosted Supabase email templates are configured separately and still use the old
value until they are pasted in again. UI-DIRECTIONS.html and UI-PREVIEW.html
are historical studies and keep their original swatches.

### Ticket footer and header actions · 18 December 2026

The public footer (`src/components/site-footer.tsx`, `src/app/footer.css`) is
Partiful's footer card cut into Eventporte's ticket shape. The ink card sits
32 px from the page edges (16 px below 810 px), is close to a screen tall and
ends in a full-width mark and "Gadar" wordmark. A dashed tear line meets each
edge at a V notch and separates a barcode stub, drawn from the tagline. The stub
sits right on wide screens. Below 810 px it moves under the body, the notches
move to the side edges and the link columns fold into an accordion. Links point
only at real routes and discovery filters.

The header pairs a quiet "Log in" (white, divider border) with a filled
"Create event", both 44 px tall with the 14 px control radius used by Share and
search. The mobile menu stacks them at full width.

Browser evidence: footer at 1440, 1200, 1024, 768 and 375 px; header on the
homepage and an event page at desktop, mobile menu at 375 px.

### Buttons and colour roles · 18 December 2026

Superseded the 14 px control radius and outline secondaries above after
measuring Partiful, Luma, Eventbrite, DICE, Shotgun and Tix Africa. Leaders use
one shape everywhere, tinted (not outlined) secondaries and an accent that means
only "do this".

- `Button` (`src/components/ui/button.tsx`) is a pill. Variants: `default`
  (orange, one per screen), `secondary` (6% ink tint, no border), `ghost`,
  `destructive` (confirm dialogs only) and `link`. Sizes: `sm` 36 px on desktop
  (44 px touch), `default` 44 px, `lg` 52 px for the ticket/register action,
  `icon` 44 px circle. `outline` and `compact` were removed.
- Selected states use ink: category tabs, workspace tabs, the current sidebar
  page (ink text on a 7% tint), editor segments, chosen ticket tier and
  visibility option, the active code slot.
- Hover never turns text orange; it underlines or adds a tint.
- Decorative icons (event facts, empty states, onboarding, preview) and
  category labels are plum.
- Status badges come from `Status`/`EventStatus` (`src/components/ui/status.tsx`):
  Published green, Postponed and Unapplied edits amber, Draft, Cancelled and
  Ended neutral with distinct icons. Red is for errors only.
- Sign out moved out of the sidebar navigation into an account menu under the
  organizer's name, with Organizer settings. The My tickets switch is a plain
  row so only the current page is filled.
- Management keeps Publish as the only orange action (Edit event and Private
  preview are secondary; readiness links are ink). The door keeps Scan QR as
  primary; Check QR and Search are secondary.

Browser evidence: homepage, event page, events list, account menu, management,
editor and door check-in at desktop; dashboard drawer with account menu, event
page and homepage at 375 px. Sign out itself was not clicked.

### Sidebar emphasis and focus states · 18 December 2026

The sidebar has no divider. The ⇆ My tickets / My events switch is the raised
element: a white card with `--shadow-raised` (hairline, contact and soft ambient
layers) and a 16 px radius, or a 24 px squircle where `corner-shape` is
supported. Switching between attending and organizing is the most used utility,
so it gets the emphasis. The account row below is quiet (no card, hover fill),
and its menu holds settings and sign out.

Focus and selection now share warm tokens instead of a 3 px ink outline:
`--ring` (action colour), `--ring-halo` (18% tint) and `--selected` (5% tint).
- Keyboard focus on buttons and links: 2 px ring, 2 px offset.
- Text fields: the border turns to the ring with a 3 px halo. The filled search
  pill turns white with a 1 px ring and halo.
- Selected option cards (visibility, ticket tiers): 1.5 px inset ring and faint
  tint. Keyboard focus adds the halo; the inner radio has no second ring.
- Text tabs have 8 px internal room so their rounded focus ring is not clipped.
The ring passes 3:1 against white and canvas (4.76 and 4.53). The dark footer
keeps its apricot focus colour. Checked on desktop and in the 375 px drawer.

### Overview tabs, section links and event cards · 18 December 2026

- **Shadows mean "above the page".** Use them only for menus, dialogs and the
  My tickets switch. Never on content in a list: cards, rows and panels stay
  flat (filled or containerless).
- **Active tab bar stays ink.** Red marks actions and focus. Tab counts are
  plain numerals in the label's own size, like Stripe and Linear: muted
  normally, with the active count in pressed red (#AF3712). We tried tinted
  pills and dropped them, because a single digit makes a circle that reads as
  an unread badge. Tabs announce as "Upcoming, 4".
- **Section links ("View all")** are plain ink text with a muted chevron and no
  underline, like Eventbrite's section links. Underlines stay on links inside
  sentences and next to other text.
- **Event cards are posters.** The artwork leads, at 4:3 with an 18 px radius
  (a 28 px squircle where supported). Text sits on the page with no container:
  - On the image: a white date tag (day, with the month in pressed red) and a
    dark countdown or status tag.
  - Below the image: the name, then weekday, time and venue, then a
    registration meter (count over capacity, with a primary bar that turns green
    when full).
  - Past events show their final count instead of a meter.
  - Drafts show the event illustration with "Continue editing".

  The name's button covers the whole card. ↗ and delete sit above it. Hover
  zooms the artwork slightly (off under reduced motion). Keyboard focus rings
  the artwork, following its curve (2 px white gap, then a 2 px ring), and
  underlines the name. A loose outline around image and text together read as
  a box. The grid auto-fills at 240 px minimum, so one column on
  phones.
  Class prefix `ecard-`, because `.poster` belongs to discovery.
- **Registration totals** come from `ticket_types.issued/quantity`, which the
  owner's client can already read under row-level security. If the read fails,
  the cards drop the meter rather than failing the workspace. This is not yet
  verified against hosted data.
- **Temporary:** the preview banner has a Cards Before/After toggle that
  renders the previous rows (`.legacy-rows`, `beforeCards` in the workspace
  context) for comparison. Delete both once the review is done.
- **Demo link:** /preview/dashboard?demo opens the preview with ten sample
  events covering every card state: upcoming, full, unapplied edits, two kinds
  of draft, postponed, cancelled and ended. Plain /preview/dashboard keeps the
  empty new-organizer default.
