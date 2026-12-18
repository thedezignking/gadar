import Link from "next/link";
import { cookies } from "next/headers";
import SiteFrame from "@/components/site-frame";
import { bookingReceipt } from "@/lib/registration";
import { ticketCookie, ticketQR } from "@/lib/tickets/server";
import "@/app/events/[slug]/event.css";
export const metadata = {
  title: "Your tickets · Gadar",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const token = (await cookies()).get(ticketCookie(id))?.value || "";
  let r = null;
  let failed = false;
  try {
    r = await bookingReceipt(id, token);
  } catch {
    failed = true;
  }
  const active = r?.status === "confirmed" && r.event.status === "published";
  return (
    <SiteFrame>
      <main className="detail">
        <section className="ticket-shell space-y-6">
          <h1 className="text-page">
            {r
              ? "Your tickets"
              : failed
                ? "Tickets couldn’t load"
                : "Open your private tickets"}
          </h1>
          {r ? (
            <>
              <div className="ticket-event-summary">
              <h2 className="text-section">{r.event.title}</h2>
              <p>
                {new Date(r.event.start).toLocaleString("en-GB", {
                  timeZone: r.event.timezone,
                  dateStyle: "full",
                  timeStyle: "short",
                })}{" "}
                {r.event.timezone === "Africa/Lagos" ? "WAT" : r.event.timezone}
              </p>
              <p>
                {[r.event.venue, r.event.address].filter(Boolean).join(", ")}
              </p>
              <p>
                {r.fullName} · {r.ticket}
              </p>
              </div>
              {active ? (
                <>
                  <p>
                    Show one code per person at entry. Keep your codes private.
                  </p>
                  {await Promise.all(
                    (r.tickets || []).map(async (t) => {
                      const qr = await ticketQR(t);
                      return (
                        <article key={t.id} className="ticket-panel admission-ticket space-y-3">
                          <h2>
                            Ticket {t.ordinal} of {r.places}
                          </h2>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qr}
                            width={360}
                            height={360}
                            alt={"QR code for ticket " + t.ordinal}
                            className="mx-auto h-auto max-w-full bg-white"
                          />
                          <p className="text-sm">
                            Reference {t.id.slice(0, 8).toUpperCase()}
                          </p>
                        </article>
                      );
                    }),
                  )}
                </>
              ) : (
                <p role="status">
                  This booking or event is no longer active. These tickets
                  cannot be used for admission.
                </p>
              )}
              <Link
                className="text-primary underline"
                href={"/events/" + r.event.slug}
              >
                Current event details
              </Link>
            </>
          ) : (
            <>
              <p>
                {failed
                  ? "Refresh to try again. Your booking is unaffected."
                  : "Use the browser you registered in, or request a fresh email link."}
              </p>
              <Link className="text-primary underline" href="/tickets">
                Recover tickets
              </Link>
            </>
          )}
        </section>
      </main>
    </SiteFrame>
  );
}
