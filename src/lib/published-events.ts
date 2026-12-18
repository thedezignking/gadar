import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/supabase/config";
import { cities, dayMs, type Listing } from "@/lib/events";
export type PublishedEvent = {
  status?: string;
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  start: string;
  end: string;
  timezone: "Africa/Lagos" | "UTC";
  format: "in_person" | "online";
  venue: string;
  address: string;
  visibility: "public" | "unlisted";
  host: string;
  artwork: string;
  artworkFit: "contain" | "cover";
  tickets: {
    /** Bookable ticket type id. Absent only in local browser previews. */
    id: string;
    start?: string | null;
    end?: string | null;
    name: string;
    description: string;
    quantity: number;
    price: number;
  }[];
};
/** Strips the editor's text markers for plain-text uses such as share metadata. */
export function plainDescription(text: string, length = 180) {
  const plain = text
    .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g, "$1$2")
    .replace(/^- /gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > length
    ? plain.slice(0, length - 1).trimEnd() + "…"
    : plain;
}
// Metadata and the page share one lookup per request.
export const publishedEvent = cache(async function publishedEvent(
  slug: string,
): Promise<PublishedEvent | null> {
  const env = config();
  if (!env || !/^event-[0-9a-f-]{36}$/.test(slug)) return null;
  const db = createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("event_page", { p_slug: slug });
  if (error) throw Error("The event page couldn’t load.");
  if (!data) return null;
  const page = data as PublishedEvent;
  return {
    ...page,
    artwork: db.storage.from("gadar-public").getPublicUrl(page.artwork).data
      .publicUrl,
  };
});

type DiscoveryRecord = PublishedEvent & {
  publishedAt: string;
  soldOut?: boolean;
};
const wat = 3600000;
const places = cities.filter((c) => c !== "All locations" && c !== "Online");
// Published events have free-text addresses; match a known city for the
// location filter and otherwise show the last part of the address.
function cityFor(e: DiscoveryRecord) {
  if (e.format === "online") return "Online";
  const text = (e.venue + " " + e.address).toLowerCase();
  return (
    places.find((c) => text.includes(c.toLowerCase())) ||
    e.address.split(",").pop()?.trim() ||
    ""
  );
}
/** Maps public snapshots to discovery listings, in WAT like the demo programme. */
export function toListings(
  records: DiscoveryRecord[],
  image: (path: string) => string,
): Listing[] {
  const order = [...records].sort((a, b) =>
    a.publishedAt.localeCompare(b.publishedAt),
  );
  return records.map((e) => {
    const local = Date.parse(e.start) + wat;
    const date = Math.floor(local / dayMs);
    const minutes = Math.floor((local % dayMs) / 60000);
    // Snapshot prices are kobo; discovery filters work in whole naira.
    const price = e.tickets.length
      ? Math.min(...e.tickets.map((t) => t.price)) / 100
      : 0;
    return {
      id: e.slug,
      title: e.title,
      city: cityFor(e),
      category: e.category as Listing["category"],
      venue: e.format === "online" ? "Online event" : e.venue,
      price,
      time: new Date(local).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
      }),
      art: "",
      description: plainDescription(e.description, 2000),
      sold: !!e.soldOut,
      date,
      minutes,
      // Demo listings use 0–99; real publications sort as newer.
      index: 1000 + order.indexOf(e),
      when: new Date(date * dayMs).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      cost: e.soldOut
        ? "Sold out"
        : price
          ? "From ₦" + price.toLocaleString("en-NG")
          : "Free",
      live: true,
      image: image(e.artwork),
      fit: e.artworkFit,
    };
  });
}
/** Current public publications for discovery. Never includes unlisted or ended events. */
export async function discoverableEvents(): Promise<Listing[]> {
  const env = config();
  if (!env) return [];
  const db = createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("discover_events");
  if (error) throw Error("Live events couldn’t load.");
  return toListings(
    (data || []) as DiscoveryRecord[],
    (path) => db.storage.from("gadar-public").getPublicUrl(path).data.publicUrl,
  );
}
