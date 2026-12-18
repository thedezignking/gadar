"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { localRead } from "@/lib/editor/local";
import { instant } from "@/lib/editor/model";
import type { PublishedEvent } from "@/lib/published-events";
import PublishedPage from "./published-page";
export default function LocalPublished({ id }: { id: string }) {
  const [page, setPage] = useState<PublishedEvent | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true,
      url = "";
    async function load() {
      try {
        const row = (await localRead(id))[0],
          p = row?.publication;
        if (!p) throw Error("No local publication exists for this event.");
        const d = p.data;
        url = p.artwork ? URL.createObjectURL(p.artwork) : "";
        if (active)
          setPage({
            id,
            slug: p.slug,
            title: d.title,
            description: d.description,
            category: d.category,
            start: instant(d.start, d.timezone)!,
            end: instant(d.end, d.timezone)!,
            timezone: d.timezone,
            format: d.format,
            venue: d.format === "online" ? "Online event" : d.venue,
            address: d.format === "online" ? "" : d.address,
            visibility: d.visibility,
            host: p.host,
            artwork: url,
            artworkFit: d.artworkFit,
            tickets: d.tickets.map((t) => ({
              id: t.id,
              name: t.name,
              description: t.description,
              quantity: Number(t.quantity),
              price: 0,
            })),
          });
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Couldn’t load preview.");
      }
    }
    void load();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  if (error)
    return (
      <main className="mx-auto max-w-lg space-y-5 px-6 py-24">
        <h1 className="text-page">Local event unavailable</h1>
        <p>{error}</p>
        <Link
          className="text-primary underline"
          href="/preview/dashboard/events"
        >
          Back to your events
        </Link>
      </main>
    );
  return page ? (
    <PublishedPage event={page} local />
  ) : (
    <p className="p-10" role="status">
      Opening local publication…
    </p>
  );
}
