import Link from "next/link";
import { attendees } from "@/app/dashboard/attendee-actions";
import Door from "@/components/check-in/door";
export const metadata = {
  title: "Check-in · Gadar",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await attendees(id);
  return (
    <>
      <Link
        className="block mb-6 text-primary underline"
        href={"/dashboard/events/" + id}
      >
        Back to event management
      </Link>
      {"error" in data ? (
        <p role="alert">{data.error}</p>
      ) : (
        <Door id={id} title={data.title} status={data.status} />
      )}
    </>
  );
}
