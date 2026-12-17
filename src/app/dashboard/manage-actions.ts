"use server";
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
