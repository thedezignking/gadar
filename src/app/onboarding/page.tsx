import { redirect } from "next/navigation";
import { config, destination } from "@/lib/supabase/config";
import { requireUser } from "@/lib/supabase/server";
import { organizerFor } from "@/lib/supabase/organizer";
import Onboarding from "@/components/onboarding";
export const metadata = { title: "Set up your organizer profile · Gadar" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = destination((await searchParams).next);
  // An explicit preview is available while the hosted connection is pending.
  if (!config())
    return (
      <Onboarding preview next={next} email="you@example.com" fullName="" />
    );
  const user = await requireUser(next);
  if (await organizerFor(user.id)) redirect(next);
  return (
    <Onboarding
      next={next}
      email={user.email || ""}
      fullName={String(
        user.user_metadata?.full_name || user.user_metadata?.name || "",
      ).slice(0, 160)}
    />
  );
}
