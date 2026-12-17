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
import { Share } from "./event-page";
import { FormattedDescription } from "@/components/editor/description";
import type { PublishedEvent } from "@/lib/published-events";
import "@/app/events/[slug]/event.css";

export default function PublishedPage({
  event: e,
  local = false,
  back = "",
}: {
  event: PublishedEvent;
  local?: boolean;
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
                {e.tickets.map((t, i) => (
                  <div key={i} className="tier">
                    <span>
                      {t.name}
                      <small>{t.description}</small>
                    </span>
                    <strong>Free</strong>
                  </div>
                ))}
                <p className="text-sm text-muted-foreground">
                  Registration will open when ticketing is available. No places
                  can be booked yet.
                </p>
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
