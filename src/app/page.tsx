import { connection } from "next/server";
import Discovery from "@/components/discovery/discovery";
import { lagosDay, type Listing } from "@/lib/events";
import { discoverableEvents } from "@/lib/published-events";
import { redirect } from "next/navigation";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { event, ...other } = await searchParams;
  if (typeof event === "string" && event) {
    const back = new URLSearchParams();
    for (const [k, v] of Object.entries(other))
      if (typeof v === "string") back.set(k, v);
    redirect(
      "/events/" +
        (/^[a-z0-9-]+$/.test(event) ? event : "unknown") +
        (back.size ? "?from=" + encodeURIComponent(back.toString()) : ""),
    );
  }
  await connection();
  let live: Listing[] = [],
    liveFailed = false;
  try {
    live = await discoverableEvents();
  } catch {
    // Discovery still works with demo listings if the live query fails.
    liveFailed = true;
  }
  return <Discovery day={lagosDay()} live={live} liveFailed={liveFailed} />;
}
