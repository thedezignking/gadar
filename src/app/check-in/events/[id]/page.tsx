import Link from "next/link";
import { doorAttendees } from "../../actions";
import Door from "@/components/check-in/door";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await doorAttendees(id);
  return (
    <>
      <Link className="block mb-6 text-primary underline" href="/check-in">
        Your check-in events
      </Link>
      {"error" in data ? (
        <p role="alert">{data.error}</p>
      ) : (
        <Door id={id} title={data.title} status={data.status} restricted />
      )}
    </>
  );
}
