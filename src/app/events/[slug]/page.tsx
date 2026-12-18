import { publishedEvent, plainDescription } from "@/lib/published-events";
import PublishedPage from "@/components/event/published-page";
import { ticketAvailability } from "@/lib/registration";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { lookup, details, related } from "@/lib/event-details";
import { defaults } from "@/lib/events";
import EventPage from "@/components/event/event-page";
import "./event.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ from?: string }>;
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const live = await publishedEvent(slug);
  if (live) {
    const origin = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const url = new URL("/events/" + live.slug, origin).href;
    return {
      title: live.title + " · Gadar",
      description: plainDescription(live.description),
      alternates: { canonical: url },
      // Unlisted pages are reachable by link only and stay out of search.
      ...(live.visibility === "unlisted" && {
        robots: { index: false, follow: false },
      }),
      openGraph: {
        title: live.title,
        description: "Free event · " + live.venue,
        siteName: "Gadar",
        type: "website",
        url,
        images: [live.artwork],
      },
      twitter: { card: "summary_large_image", images: [live.artwork] },
    };
  }
  const event = lookup(slug);
  if (!event) return { title: "Event not found · Gadar" };
  const h = await headers();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL
      ? "https://" + process.env.VERCEL_URL
      : "http://localhost:" + (h.get("host")?.match(/:(\d+)$/)?.[1] || "3000"));
  const url = new URL("/events/" + event.id, origin).href;
  const title = event.title + " · Gadar";
  const description = [
    details(event).day,
    event.time + " WAT",
    event.city,
    event.cost,
    "Demo event",
  ].join(" · ");
  const images = [
    { url: url + "/preview", width: 1200, height: 630, alt: event.title },
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images,
      siteName: "Gadar",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const slug = (await params).slug;
  const { from } = await searchParams;
  // Only known discovery parameters survive the round trip.
  const query = new URLSearchParams();
  if (typeof from === "string")
    for (const [k, v] of new URLSearchParams(from)) {
      if (Object.hasOwn(defaults, k) || k === "show") query.set(k, v);
    }
  const live = await publishedEvent(slug);
  if (live)
    return (
      <PublishedPage
        event={live}
        back={query.toString()}
        availability={await ticketAvailability(slug)}
      />
    );
  const item = lookup(slug);
  if (!item) notFound();
  return (
    <EventPage
      key={item.id}
      item={item}
      more={related(item)}
      back={query.toString()}
    />
  );
}
