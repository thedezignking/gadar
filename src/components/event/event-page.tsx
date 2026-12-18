"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CalendarBlankIcon,
  CalendarPlusIcon,
  MapPinIcon,
  ShareNetworkIcon,
  ArrowsOutSimpleIcon,
  GlobeIcon,
  TicketIcon,
  CopyIcon,
  WhatsappLogoIcon,
  XLogoIcon,
  FacebookLogoIcon,
  EnvelopeSimpleIcon,
  CheckIcon,
} from "@phosphor-icons/react";
import { Card, Artwork } from "@/components/discovery/cards";
import SiteFrame from "@/components/site-frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { details } from "@/lib/event-details";
import type { Listing } from "@/lib/events";

export function Share({
  item,
}: {
  item: { id: string; title: string; live?: boolean };
}) {
  const [message, set] = useState("");
  const url = new URL("/events/" + item.id, window.location.origin).href;
  const title = item.title + (item.live ? " · Gadar" : " · Gadar demo");
  const text = encodeURIComponent(title + " " + url);
  const link = encodeURIComponent(url);
  const links = [
    ["WhatsApp", WhatsappLogoIcon, "https://wa.me/?text=" + text],
    ["X", XLogoIcon, "https://twitter.com/intent/tweet?text=" + text],
    [
      "Facebook",
      FacebookLogoIcon,
      "https://www.facebook.com/sharer/sharer.php?u=" + link,
    ],
    [
      "Email",
      EnvelopeSimpleIcon,
      "mailto:?subject=" + encodeURIComponent(title) + "&body=" + text,
    ],
  ] as const;
  return (
    <>
      <DialogTitle className="text-section">Share event</DialogTitle>
      <DialogDescription>{item.title}</DialogDescription>
      <div className="flex justify-between gap-2">
        {links.map(([name, Icon, href]) => (
          <a
            className="grid justify-items-center gap-2 text-sm hover:text-foreground hover:underline"
            key={name}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="round">
              <Icon size={24} />
            </span>
            {name}
          </a>
        ))}
      </div>
      <input
        className="rounded-control border p-3 w-full"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        aria-label="Event link"
      />
      <Button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set("Link copied");
          } catch {
            set("Select the link above to copy it manually.");
          }
        }}
      >
        {message === "Link copied" ? <CheckIcon /> : <CopyIcon />}Copy link
      </Button>
      {typeof navigator.share === "function" && (
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.share({ title, url });
            } catch (err) {
              if (!(err instanceof Error && err.name === "AbortError"))
                set("Sharing unavailable. Copy the link instead.");
            }
          }}
        >
          Share via device
        </Button>
      )}
      <span role="status">{message}</span>
    </>
  );
}

export default function EventPage({
  item: e,
  more,
  back,
}: {
  item: Listing;
  more: Listing[];
  back: string;
}) {
  const { host, online, day, address, tickets, tint } = details(e);
  const [modal, show] = useState<"art" | "share" | "tickets" | null>(null);
  const [choice, select] = useState(0);
  const [map, loadMap] = useState(false);
  const encoded = encodeURIComponent(address);
  const directions =
    "https://www.google.com/maps/search/?api=1&query=" + encoded;
  const share = (
    <button className="event-action" onClick={() => show("share")}>
      <ShareNetworkIcon />
      Share
    </button>
  );
  const ticketList = (group: string) => (
    <fieldset className="space-y-3">
      <legend className="sr-only">Ticket options</legend>
      {tickets.map((ticket, i) => (
        <label className="tier" key={ticket.name}>
          {!e.sold && tickets.length > 1 && (
            <input
              type="radio"
              name={group}
              checked={i === choice}
              onChange={() => select(i)}
            />
          )}
          <span>
            {ticket.name}
            {ticket.info && <small>{ticket.info}</small>}
          </span>
          <strong>{ticket.price}</strong>
        </label>
      ))}
    </fieldset>
  );
  const demo = (
    <p className="text-sm text-muted-foreground">
      This is a demo event. Registration is unavailable.
    </p>
  );
  const hosted = (
    <div className="organizer">
      <span aria-hidden>
        {host
          .split(" ")
          .slice(0, 2)
          .map((w) => w[0])
          .join("")}
      </span>
      <div>
        <small>Hosted by</small>
        <strong>{host}</strong>
      </div>
    </div>
  );
  return (
    <SiteFrame>
      <main
        className="detail"
        style={{ "--wash": tint } as React.CSSProperties}
      >
        <div className="wrap event-wrap">
          <div className="event-tools">
            <Link
              className="event-action"
              href={back ? "/?" + back + "#explore" : "/#explore"}
            >
              <ArrowLeftIcon />
              Back to events
            </Link>
            {share}
          </div>
          <div className="event-columns">
            <aside>
              <div className="pin">
                <button
                  aria-label="Expand event artwork"
                  className="square event-art"
                  onClick={() => show("art")}
                >
                  <Artwork item={e} eager />
                  <span>
                    <ArrowsOutSimpleIcon size={20} />
                  </span>
                </button>
                {hosted}
                <a
                  className="event-action desktop-calendar"
                  href={"/events/" + e.id + "/calendar"}
                  download
                >
                  <CalendarPlusIcon />
                  Add to calendar
                </a>
              </div>
            </aside>
            <article className="story">
              <div className="tags">
                <span>{e.category}</span>
                <span>Demo event</span>
              </div>
              <h1>{e.title}</h1>
              <div className="fact">
                <span>
                  <CalendarBlankIcon />
                </span>
                <div>
                  <strong>{day}</strong>
                  <p>{e.time} · West Africa Time</p>
                </div>
              </div>
              <div className="fact">
                <span>{online ? <GlobeIcon /> : <MapPinIcon />}</span>
                <div>
                  <strong>{e.venue}</strong>
                  {online ? (
                    <p>Online event</p>
                  ) : (
                    <p>
                      {e.city}, Nigeria{" "}
                      <a
                        href={directions}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Get directions <ArrowUpRightIcon />
                      </a>
                    </p>
                  )}
                </div>
              </div>
              <div className="mobile-host">
                {hosted}
                <a
                  className="event-action"
                  href={"/events/" + e.id + "/calendar"}
                  download
                >
                  <CalendarPlusIcon />
                  Add to calendar
                </a>
              </div>
              <section className="ticket-panel">
                <h2>Tickets</h2>
                {ticketList("desktop-ticket")}
                <Button
                  size="lg"
                  disabled={e.sold}
                  onClick={() => show("tickets")}
                >
                  <TicketIcon weight="bold" />
                  {e.sold ? "Sold out" : "Preview ticket"}
                </Button>
                {demo}
              </section>
              <section className="details-block">
                <h2>About this event</h2>
                <p>{e.description}</p>
              </section>
              {!online && (
                <section className="details-block">
                  <h2>Location</h2>
                  <p>{address}</p>
                  {map ? (
                    <iframe
                      title={"Map of " + address}
                      loading="lazy"
                      src={
                        "https://maps.google.com/maps?q=" +
                        encoded +
                        "&output=embed"
                      }
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  ) : (
                    <button
                      className="map-trigger"
                      onClick={() => loadMap(true)}
                    >
                      <MapPinIcon weight="duotone" size={28} />
                      Show Google map
                    </button>
                  )}
                  <a
                    className="event-action"
                    href={directions}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open in Google Maps <ArrowUpRightIcon />
                  </a>
                </section>
              )}
            </article>
          </div>
        </div>
        <section className="wrap other">
          <h2>More events you might like</h2>
          <div className="related">
            {more.map((item) => (
              <Card key={item.id} item={item} back={back} />
            ))}
          </div>
        </section>
        <div className="booking">
          <div>
            <small>Demo event</small>
            <strong>
              {tickets.length > 1 ? "From " : ""}
              {e.cost}
            </strong>
          </div>
          <Button size="lg" disabled={e.sold} onClick={() => show("tickets")}>
            {e.sold ? "Sold out" : "View tickets"}
          </Button>
        </div>
      </main>
      <Dialog
        open={!!modal}
        onOpenChange={(v) => {
          if (!v) show(null);
        }}
      >
        <DialogContent
          className={
            "max-h-[92dvh] overflow-y-auto p-6 sm:max-w-md " +
            (modal === "art" ? "expanded" : modal === "tickets" ? "sheet" : "")
          }
        >
          {modal === "art" && (
            <>
              <DialogTitle className="sr-only">{e.title} artwork</DialogTitle>
              <div className="square">
                <Artwork item={e} eager />
              </div>
            </>
          )}
          {modal === "share" && <Share item={e} />}
          {modal === "tickets" && (
            <>
              <DialogTitle className="text-section">Ticket preview</DialogTitle>
              <DialogDescription>
                {e.title} · {e.when}
              </DialogDescription>
              <div className="sheet-options">{ticketList("mobile-ticket")}</div>
              <div className="preview-ticket">
                <TicketIcon size={32} weight="duotone" />
                <strong>{tickets[choice].name}</strong>
                <span>{tickets[choice].price}</span>
                <small>Demo · Not valid for entry</small>
              </div>
              {demo}
              <Button onClick={() => show(null)}>Done</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SiteFrame>
  );
}
