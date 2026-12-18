import Link from "next/link";
import { openBookingTickets } from "@/app/tickets/actions";
import { Button } from "@/components/ui/button";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import {
  CalendarBlankIcon,
  CheckCircleIcon,
  MapPinIcon,
  GlobeIcon,
  TicketIcon,
} from "@phosphor-icons/react/ssr";
import SiteFrame from "@/components/site-frame";
import { bookingReceipt, receiptCookie } from "@/lib/registration";
import "@/app/events/[slug]/event.css";

export const metadata: Metadata = {
  title: "Your booking · Gadar",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = (await params).id;
  const token = (await cookies()).get(receiptCookie(id))?.value || "";
  let receipt = null,
    failed = false;
  try {
    receipt = await bookingReceipt(id, token);
  } catch {
    failed = true;
  }
  return (
    <SiteFrame>
      <main className="detail">
        <div className="ticket-shell">
          {receipt ? (
            <Booking receipt={receipt} />
          ) : (
            <section className="space-y-4">
              <h1 className="text-page">
                {failed
                  ? "Your booking couldn’t load"
                  : "This booking opens on the device that made it"}
              </h1>
              <p className="text-muted-foreground">
                {failed
                  ? "Refresh to try again. Your registration is unaffected."
                  : "For privacy, a booking receipt only opens in the browser used to register. Request a private ticket link through My tickets."}
              </p>
              <Link className="text-primary underline" href="/">
                Discover events
              </Link>
            </section>
          )}
        </div>
        <div className="h-16" />
      </main>
    </SiteFrame>
  );
}

function Booking({
  receipt: r,
}: {
  receipt: NonNullable<Awaited<ReturnType<typeof bookingReceipt>>>;
}) {
  const e = r.event,
    confirmed = r.status === "confirmed" && e.status === "published";
  return (
    <section className="space-y-6">
      <div className="flex items-start gap-3">
        <CheckCircleIcon
          size={36}
          weight="duotone"
          className={confirmed ? "text-success" : "text-muted-foreground"}
        />
        <div>
          <h1 className="text-page">
            {confirmed ? "You’re registered" : "Booking not active"}
          </h1>
          <p className="text-muted-foreground">
            {confirmed
              ? "Your tickets are ready. Email delivery may take a few minutes."
              : "This booking or its event is no longer active."}
          </p>
        </div>
      </div>
      <div className="ticket-panel booking-summary" style={{ display: "grid", gap: 12 }}>
        <h2>{e.title}</h2>
        <div className="fact">
          <span>
            <CalendarBlankIcon />
          </span>
          <div>
            <strong>
              {new Date(e.start).toLocaleDateString("en-GB", {
                timeZone: e.timezone,
                dateStyle: "full",
              })}
            </strong>
            <p>
              {new Date(e.start).toLocaleTimeString("en-GB", {
                timeZone: e.timezone,
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              {e.timezone === "UTC" ? "UTC" : "WAT"}
            </p>
          </div>
        </div>
        <div className="fact">
          <span>{e.format === "online" ? <GlobeIcon /> : <MapPinIcon />}</span>
          <div>
            <strong>{e.venue}</strong>
            <p>
              {e.format === "online"
                ? "Joining details will come from the organizer."
                : e.address}
            </p>
          </div>
        </div>
        <div className="fact">
          <span>
            <TicketIcon />
          </span>
          <div>
            <strong>
              {r.ticket} · {r.places} {r.places === 1 ? "place" : "places"} ·
              Free
            </strong>
            <p>
              {r.fullName} · {r.email}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Booking {r.id.slice(0, 8).toUpperCase()} · Registered{" "}
          {new Date(r.createdAt).toLocaleString("en-GB", {
            timeZone: "Africa/Lagos",
            dateStyle: "medium",
            timeStyle: "short",
          })}{" "}
          WAT · Hosted by {e.host}
        </p>
      </div>
      <form action={openBookingTickets}>
        <input type="hidden" name="id" value={r.id} />
        <Button type="submit">Open QR tickets</Button>
      </form>
      <Link className="text-primary underline block" href="/tickets">
        Email my tickets again
      </Link>
      <Link className="text-primary underline" href={"/events/" + e.slug}>
        View event details
      </Link>
    </section>
  );
}
