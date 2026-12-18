import SiteFrame from "@/components/site-frame";
import { Button } from "@/components/ui/button";
import { openTicketLink } from "../actions";
import "@/app/events/[slug]/event.css";
export const metadata = {
  title: "Open tickets · Gadar",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  return (
    <SiteFrame>
      <main className="detail">
        <section className="wrap event-wrap max-w-xl space-y-6 pb-16">
          <h1 className="text-page">Your tickets are one step away</h1>
          <p>
            Open your tickets on this device. This private link can be used
            once.
          </p>
          <form action={openTicketLink}>
            <input type="hidden" name="token" value={token} />
            <Button type="submit">Open my tickets</Button>
          </form>
        </section>
      </main>
    </SiteFrame>
  );
}
