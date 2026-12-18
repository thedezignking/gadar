import SiteFrame from "@/components/site-frame";
import RecoveryForm from "@/components/event/recovery-form";
import "@/app/events/[slug]/event.css";
export const metadata = {
  title: "My tickets · Gadar",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const { expired } = await searchParams;
  return (
    <SiteFrame>
      <main className="detail">
        <section className="ticket-shell ticket-recovery space-y-6">
          <h1 className="text-page">Find your tickets</h1>
          <p>
            We’ll email a private link to your tickets.
          </p>
          {expired && (
            <p role="status">
              That link expired or has already been opened. Request a fresh link
              below.
            </p>
          )}
          <RecoveryForm />
          <p className="text-sm text-muted-foreground">
            Use the email you registered with. Links expire after 24 hours.
          </p>
        </section>
      </main>
    </SiteFrame>
  );
}
