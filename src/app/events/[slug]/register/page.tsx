import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import SiteFrame from "@/components/site-frame";
import RegisterForm from "@/components/event/register-form";
import { publishedEvent } from "@/lib/published-events";
import { maxPlaces, ticketAvailability } from "@/lib/registration";
import { lookup } from "@/lib/event-details";
import "../event.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ticket?: string }>;
};
export const metadata: Metadata = {
  title: "Register · Gadar",
  robots: { index: false, follow: false },
};
export default async function Page({ params, searchParams }: Props) {
  await connection();
  const slug = (await params).slug;
  const event = await publishedEvent(slug);
  if (!event) {
    // Demo events stay unavailable for registration.
    if (lookup(slug)) redirect("/events/" + slug);
    notFound();
  }
  if (event.status && event.status !== "published") redirect("/events/" + slug);
  const availability = await ticketAvailability(slug);
  const { ticket } = await searchParams;
  return (
    <SiteFrame>
      <main className="detail">
        <div className="wrap event-wrap max-w-xl">
          <div className="event-tools">
            <Link className="event-action" href={"/events/" + slug}>
              <ArrowLeftIcon />
              Back to event
            </Link>
          </div>
          <p className="text-sm font-semibold text-primary">
            {new Date(event.start).toLocaleString("en-GB", {
              timeZone: event.timezone,
              dateStyle: "full",
              timeStyle: "short",
            })}{" "}
            {event.timezone === "UTC" ? "UTC" : "WAT"}
          </p>
          <h1 className="mt-1 mb-2 text-page">{event.title}</h1>
          <p className="mb-8 text-muted-foreground">
            {event.format === "online"
              ? "Online event"
              : event.venue + ", " + event.address}
          </p>
          {availability ? (
            <RegisterForm
              event={event}
              availability={availability}
              selected={typeof ticket === "string" ? ticket : undefined}
              request={crypto.randomUUID()}
              maxPlaces={maxPlaces}
            />
          ) : (
            <p role="alert">
              Ticket availability couldn’t load. Refresh to try again.
            </p>
          )}
        </div>
        <div className="h-16" />
      </main>
    </SiteFrame>
  );
}
