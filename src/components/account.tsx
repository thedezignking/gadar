import { redirect } from "next/navigation";
import { organizerFor } from "@/lib/supabase/organizer";
import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
export default async function Dashboard({
  creating = false,
  searchParams,
}: {
  creating?: boolean;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser(
    creating ? "/dashboard/events/new" : "/dashboard",
  );
  const organizer = await organizerFor(user.id);
  if (!organizer)
    redirect(
      "/onboarding?next=" +
        encodeURIComponent(creating ? "/dashboard/events/new" : "/dashboard"),
    );
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <Link href="/" className="brand">
        Gadar
      </Link>
      <section className="my-10 grid gap-5 rounded-panel border bg-card p-8">
        <h1 className="text-page">
          {creating ? "Create an event" : "Organizer account"}
        </h1>
        <p className="break-words text-xl font-semibold">{organizer.name}</p>
        <p className="break-all">
          Signed in as <strong>{user.email}</strong>
        </p>
        <p>
          The event editor and organizer workspace are coming in the next
          phases.
        </p>
        {(await searchParams).error === "logout" && (
          <p role="alert">
            Sign-out failed. Check your connection and try again.
          </p>
        )}
        <form action={signOut}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </section>
      <Link className="text-primary underline" href="/">
        Browse events
      </Link>
    </main>
  );
}
