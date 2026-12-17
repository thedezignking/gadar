import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/supabase/config";
export type PublishedEvent = {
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
