"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeftIcon,
  ShareNetworkIcon,
  CalendarBlankIcon,
  MapPinIcon,
  TicketIcon,
  GlobeIcon,
} from "@phosphor-icons/react";
import SiteFrame from "@/components/site-frame";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { buttonVariants } from "@/components/ui/button";
import { Share } from "./event-page";
import { FormattedDescription } from "@/components/editor/description";
import type { PublishedEvent } from "@/lib/published-events";
import "@/app/events/[slug]/event.css";

export default function PublishedPage({
  event: e,
  local = false,
  back = "",
  availability,
}: {
  event: PublishedEvent;
  local?: boolean;
  /** Live places per ticket type; null when it couldn’t load. */
  availability?: { id: string; remaining: number; onSale: boolean }[] | null;
  /** Discovery filters to restore on the way back. */
  back?: string;
}) {
  const [share, setShare] = useState(false);
  return (
    <SiteFrame>
      <main className="detail">
        <div className="wrap event-wrap">
          <div className="event-tools">
            <Link
              className="event-action"
              href={
                local
                  ? "/preview/dashboard/events/" + e.id
                  : back
                    ? "/?" + back + "#explore"
                    : "/#explore"
              }
            >
              <ArrowLeftIcon />
              {local ? "Back to management" : "Discover events"}
            </Link>
            {!local && (
              <button className="event-action" onClick={() => setShare(true)}>
                <ShareNetworkIcon />
                Share
              </button>
            )}
          </div>
          {local && (
            <p className="mb-6 rounded-control bg-apricot/20 p-4 text-sm text-plum">
              Local publication preview · This page exists only in this browser.
              It is not a live public event.
            </p>
          )}
          {e.status && e.status !== "published" && (
            <section role="status" className="ticket-panel mb-6">
              <h2>
                {e.status === "cancelled"
                  ? "This event is cancelled"
                  : "This event is postponed"}
              </h2>
              <p>
                Registration and admission are stopped. Existing bookings are
                kept for your records.
              </p>
            </section>
          )}
          <div className="event-columns">
            <aside>
              <div className="pin">
                <div className="square event-art">
                  {/* Public assets are immutable uploads; local assets use browser object URLs. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={e.artwork}
                    alt={e.title + " artwork"}
                    className="absolute inset-0 size-full object-contain"
                  />
                </div>
                <div className="organizer">
                  <span>
                    <TicketIcon size={24} />
                  </span>
                  <div>
                    <small>Hosted by</small>
                    <strong>{e.host}</strong>
                  </div>
                </div>
              </div>
            </aside>
            <article className="story">
              <div className="tags">
                <span>{e.category}</span>
                {e.visibility === "unlisted" && <span>Unlisted</span>}
              </div>
              <h1>{e.title}</h1>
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
                    –{" "}
                    {new Date(e.end).toLocaleString("en-GB", {
                      timeZone: e.timezone,
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    {e.timezone === "UTC" ? "UTC" : "WAT"}
                  </p>
                </div>
              </div>
              <div className="fact">
                <span>
                  {e.format === "online" ? <GlobeIcon /> : <MapPinIcon />}
                </span>
                <div>
                  <strong>{e.venue}</strong>
                  <p>{e.address}</p>
                </div>
              </div>
              <section className="ticket-panel" style={{ display: "grid" }}>
                <h2>Tickets</h2>
                {e.tickets.map((t, i) => {
                  const s = availability?.find((a) => a.id === t.id);
                  const note = !s
                    ? t.description
                    : s.remaining <= 0
                      ? "Sold out"
                      : !s.onSale
                        ? "Not on sale now"
                        : s.remaining <= 10
                          ? s.remaining +
                            (s.remaining === 1 ? " place left" : " places left")
                          : t.description;
                  return (
                    <div key={t.id || i} className="tier">
                      <span>
                        {t.name}
                        {note && <small>{note}</small>}
                      </span>
                      <strong>Free</strong>
                    </div>
                  );
                })}
                {local ? (
                  <p className="text-sm text-muted-foreground">
                    Registration isn’t available in a local preview.
                  </p>
                ) : e.status && e.status !== "published" ? (
                  <p>Registration is closed.</p>
                ) : availability === null ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Availability couldn’t load. Refresh to try again.
                  </p>
                ) : availability?.some((a) => a.onSale && a.remaining > 0) ? (
                  <Link
                    className={buttonVariants({ size: "lg" }) + " w-full"}
                    href={"/events/" + e.slug + "/register"}
                  >
                    <TicketIcon />
                    Register for free
                  </Link>
                ) : (
                  <p role="status" className="font-semibold">
                    {availability?.every((a) => a.remaining <= 0)
                      ? "This event is fully booked."
                      : "Registration isn’t open right now."}
                  </p>
                )}
              </section>
              <section className="details-block">
                <h2>About this event</h2>
                <FormattedDescription text={e.description} />
              </section>
            </article>
          </div>
        </div>
        <div className="h-16" />
      </main>
      <Dialog open={share} onOpenChange={setShare}>
        <DialogContent className="p-6">
          <Share item={{ id: e.slug, title: e.title, live: true }} />
        </DialogContent>
      </Dialog>
    </SiteFrame>
  );
}
