"use client";
import { useWorkspace } from "@/components/dashboard/workspace";
import {
  CalendarBlankIcon,
  MapPinIcon,
  TicketIcon,
} from "@phosphor-icons/react";
import { FormattedDescription } from "./description";
import { type Draft, instant } from "@/lib/editor/model";
export default function DraftPreview({
  draft: d,
  artwork,
}: {
  draft: Draft;
  artwork: string;
}) {
  const { identity } = useWorkspace();
  const start = instant(d.start, d.timezone);
  return (
    <div className="draft-preview">
      <div className="private-banner">
        Private draft preview · Registration is unavailable.
      </div>
      <div className="draft-preview-columns">
        <div>
          <div className={"preview-art fit-" + d.artworkFit}>
            {artwork ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={artwork} alt="Your event artwork" />
            ) : (
              <TicketIcon size={64} weight="duotone" />
            )}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Hosted by{" "}
            <strong className="text-foreground">{identity.name}</strong>
          </p>
        </div>
        <article>
          <span className="text-sm font-semibold text-primary">
            {d.category || "Category not set"}
          </span>
          <h2 className="mt-3 text-page">{d.title || "Untitled event"}</h2>
          <div className="preview-fact">
            <CalendarBlankIcon size={24} />
            <p>
              {start
                ? new Date(start).toLocaleString("en-GB", {
                    timeZone: d.timezone,
                    dateStyle: "full",
                    timeStyle: "short",
                  }) + (d.timezone === "Africa/Lagos" ? " WAT" : " UTC")
                : "Date not set"}
            </p>
          </div>
          <div className="preview-fact">
            <MapPinIcon size={24} />
            <p>
              {d.format === "online"
                ? "Online event"
                : d.venue || "Venue not set"}
              <small className="block text-muted-foreground">
                {d.format === "online" ? d.onlineInfo : d.address}
              </small>
            </p>
          </div>
          <section className="preview-tickets">
            <h3>Tickets</h3>
            {d.tickets.length ? (
              d.tickets.map((t) => (
                <div key={t.id}>
                  <span>
                    {t.name}
                    <small className="block font-normal">{t.description}</small>
                  </span>
                  <strong>
                    {t.paid
                      ? "₦" + Number(t.price).toLocaleString("en-NG")
                      : "Free"}
                  </strong>
                </div>
              ))
            ) : (
              <p>No ticket types added.</p>
            )}
            <p className="text-sm text-muted-foreground">
              Preview only · No booking or payment will be made.
            </p>
          </section>
          <h3 className="mb-3 mt-8 text-section">About this event</h3>
          <FormattedDescription
            text={d.description || "Your event description will appear here."}
          />
        </article>
      </div>
    </div>
  );
}
