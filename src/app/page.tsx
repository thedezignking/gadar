import { connection } from "next/server";
import Discovery from "@/components/discovery/discovery";
import { lagosDay } from "@/lib/events";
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
  return <Discovery day={lagosDay()} />;
}
