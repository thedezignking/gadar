import Link from "next/link";
import SiteFrame from "@/components/site-frame";
export default function Missing() {
  return (
    <SiteFrame>
      <main className="mx-auto max-w-lg px-6 py-32 text-center">
        <h1 className="text-page">We couldn’t find this event</h1>
        <p className="my-6">
          Check the link or browse upcoming events on Gadar.
        </p>
        <Link className="font-semibold text-primary underline" href="/#explore">
          Explore events
        </Link>
      </main>
    </SiteFrame>
  );
}
