# Gadar

Good things happen together.

The home route hosts event discovery. The Sunroom design system lives at /design-system. The fictional programme in src/lib/events.ts uses rolling dates in Lagos time. Dedicated event pages live at /events/[slug]. Legacy /?event=… links redirect there. The from parameter preserves discovery filters and is excluded from shared links. Generated calendar files include the demo label and start time only. Set NEXT_PUBLIC_SITE_URL to the public site origin for canonical links and social preview images when deploying. All examples use temporary local state. They never send email, charge a card or create a booking.

## Local development

Use npm with a current supported Node.js release. Run `npm ci` from a clean checkout, then `npm run dev -- --hostname 127.0.0.1 --port 3100`. Open [event discovery](http://127.0.0.1:3100) or [the component gallery](http://127.0.0.1:3100/design-system).

Run `npm run lint`, `npm run typecheck` and `npm run build` before shipping. Development uses Turbopack. The production build uses Webpack to avoid Turbopack's local CSS worker port requirement in restricted environments.

## Design system

- [Sunroom foundations](docs/UI-FOUNDATIONS.md) define typography, accessible controls and icon choices. [Global styles](src/app/globals.css) map CSS variables to Tailwind utilities. Avenir Next is used when installed.
- [Base components](src/components/ui) use shadcn/ui, Base UI and Phosphor. Use the shared Button for loading states and Status for labelled outcomes. Check generated imports against the local class helper in src/lib/utils.ts.
- [Component examples](src/components/examples.tsx) and [colour and type samples](src/components/foundations.tsx) are separate from the reusable controls.
- Try Review ticket with an empty email, then enter a sample email, change the ticket type and verify the preview. Close with Escape. Check the Colours and Typography views with the keyboard.

See the [PRD](docs/PRD.md) and [build plan](docs/BUILD-PLAN.md) for the product scope.

## Organizer access

[Hosted Supabase setup](docs/SUPABASE.md) covers environment variables, email templates, Google sign-in and staging checks. Run `npm run test:db` for in-memory access tests.

The organizer workspace lives at /dashboard. Review the independent sample at /preview/dashboard and use “Show sample events” to compare the populated and first-event views.

The event editor is available at /preview/dashboard/events/new for local review. Drafts and artwork persist in this browser and can be reopened from the preview Events page. Formatting supports bold, italic, lists and HTTP/HTTPS links through the toolbar and formatting preview.
