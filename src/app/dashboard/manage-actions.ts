"use server";
import { after } from "next/server";
import { deliverTicketMail } from "@/lib/tickets/server";
import { loadEditor } from "./editor-actions";
import { currentUser, supabase } from "@/lib/supabase/server";
import { ready } from "@/lib/editor/model";
import { revalidatePath } from "next/cache";
export async function publishEvent(id: string, revision: number) {
  const user = await currentUser();
  if (!user) return { error: "Sign in again before publishing." };
  const db = (await supabase())!;
  let uploaded: string | undefined;
  try {
    const loaded = await loadEditor(id);
    if ("error" in loaded) return loaded;
    if (loaded.version !== revision)
      return { error: "This event changed. Reload before publishing." };
    if (loaded.status === "published" && loaded.publishedRevision === revision)
      return { slug: loaded.slug as string };
    const problems = ready(loaded.draft, !!loaded.draft.artworkPath);
    if (problems.length) return { error: problems[0].message };
    if (loaded.draft.tickets.some((t) => t.paid))
      return {
        error:
          "Paid tickets need payment setup. Use free-only tickets for now.",
      };
    const image = await db.storage
      .from("gadar-artwork")
      .download(loaded.draft.artworkPath!);
    if (image.error || !image.data)
      return {
        error: "Your artwork couldn’t be read. Re-upload it and retry.",
      };
    const ext =
      image.data.type === "image/png"
        ? "png"
        : image.data.type === "image/webp"
          ? "webp"
          : "jpg";
    uploaded = id + "/" + crypto.randomUUID() + "." + ext;
    const put = await db.storage
      .from("gadar-public")
      .upload(uploaded, image.data, { contentType: image.data.type });
    if (put.error)
      return { error: "The public artwork couldn’t upload. Please retry." };
    const result = await db.rpc("publish_event", {
      p_id: id,
      p_revision: revision,
      p_artwork: uploaded,
    });
    // Keep immutable uploads on an uncertain response: the transaction may have committed.
    if (result.error) {
      return {
        error:
          "Publication failed. Check event readiness and reload if another tab changed it.",
      };
    }
    after(async () => {
      try {
        await deliverTicketMail(5);
      } catch {}
    });
    revalidatePath("/dashboard");
    revalidatePath("/");
    revalidatePath("/events/" + result.data);
    return { slug: String(result.data) };
  } catch {
    return {
      error:
        "Couldn’t reach the publishing service. Reload to check the event status before retrying.",
    };
  }
}

export type RegistrationSummary = {
  tickets: { id: string; name: string; issued: number; quantity: number }[];
  rows: {
    id: string;
    full_name: string;
    email: string;
    places: number;
    kind: string;
    status: string;
    created_at: string;
    ticket_type_id: string;
  }[];
};
/** Owner-only: row-level security limits both reads to the signed-in owner's events. */
export async function eventRegistrations(
  id: string,
): Promise<RegistrationSummary | { error: string }> {
  const user = await currentUser();
  if (!user) return { error: "Sign in again to see registrations." };
  const db = (await supabase())!;
  const [tickets, rows] = await Promise.all([
    db
      .from("ticket_types")
      .select("id,name,issued,quantity")
      .eq("event_id", id)
      .order("name"),
    db
      .from("registrations")
      .select("id,full_name,email,places,kind,status,created_at,ticket_type_id")
      .eq("event_id", id)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (tickets.error || rows.error)
    return { error: "Registrations couldn’t load. Refresh to try again." };
  return { tickets: tickets.data, rows: rows.data };
}

export type ChangeReview = {
  changes: { field: string; before: string; after: string }[];
  recipients: number;
};
export async function reviewEventChange(
  id: string,
  revision: number,
): Promise<ChangeReview | { error: string }> {
  if (!(await currentUser())) return { error: "Sign in again." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("review_event_change", {
    p_id: id,
    p_revision: revision,
  });
  return error
    ? { error: "Couldn’t review changes. Reload and try again." }
    : (data as ChangeReview);
}
export async function stopEvent(
  id: string,
  revision: number,
  status: "cancelled" | "postponed",
) {
  if (!(await currentUser())) return { error: "Sign in again." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("stop_event", {
    p_id: id,
    p_revision: revision,
    p_status: status,
  });
  if (error)
    return { error: "Couldn’t change event status. Reload and try again." };
  after(async () => {
    try {
      await deliverTicketMail(5);
    } catch {}
  });
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/events/" + data);
  return { slug: String(data) };
}
