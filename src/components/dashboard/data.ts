import { requireUser, supabase } from "@/lib/supabase/server";
import { organizerFor } from "@/lib/supabase/organizer";
import { redirect } from "next/navigation";
import type { OrganizerEvent, OrganizerIdentity } from "@/lib/dashboard";
export async function dashboardData() {
  const user = await requireUser("/dashboard");
  const organizer = await organizerFor(user.id);
  if (!organizer) redirect("/onboarding?next=%2Fdashboard");
  const db = (await supabase())!;
  const [
    { data: profile, error: profileError },
    { data: events, error: eventsError },
  ] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", user.id).single(),
    db
      .from("events")
      .select(
        "id,title,slug,status,starts_at,location,artwork_path,editor_revision,published_revision",
      )
      .eq("organizer_id", organizer.id)
      .order("created_at", { ascending: false }),
  ]);
  if (profileError || eventsError)
    throw new Error("The organizer workspace could not load.");
  async function image(path: string | null) {
    if (!path) return null;
    const { data } = await db.storage
      .from("gadar-artwork")
      .createSignedUrl(path, 3600);
    return data?.signedUrl || null;
  }
  const identity: OrganizerIdentity = {
    name: organizer.name,
    fullName: profile.full_name || "",
    email: user.email || "",
    bio: organizer.bio || "",
    website: organizer.website || "",
    logo: await image(organizer.logo_path),
  };
  const records: OrganizerEvent[] = await Promise.all(
    (events || []).map(
      async ({ editor_revision, published_revision, ...e }) => ({
        ...e,
        title: e.title || "Untitled event",
        artwork: await image(e.artwork_path),
        changes:
          e.status === "published" && editor_revision !== published_revision,
      }),
    ),
  );
  return { identity, records };
}
