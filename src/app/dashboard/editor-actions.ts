"use server";
import { supabase, currentUser } from "@/lib/supabase/server";
import { organizerFor } from "@/lib/supabase/organizer";
import { parseDraft } from "@/lib/editor/model";
import { revalidatePath } from "next/cache";

export async function saveEditor(form: FormData) {
  let uploaded: string | undefined;
  const db = await supabase();
  if (!db)
    return { error: "Connect Supabase to save this draft to your account." };
  try {
    const user = await currentUser();
    if (!user)
      return { error: "Your session expired. Sign in again before saving." };
    const draft = parseDraft(JSON.parse(String(form.get("draft"))));
    const revision = Number(form.get("revision"));
    if (!Number.isSafeInteger(revision) || revision < 0)
      return { error: "Invalid draft version." };
    const file = form.get("artwork");
    if (file instanceof File && file.size) {
      if (file.size > 2 * 1024 * 1024)
        return { error: "Artwork must be under 2 MB." };
      const bytes = Buffer.from(await file.arrayBuffer());
      const ext = bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "png"
        : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
          ? "jpg"
          : bytes.toString("ascii", 0, 4) === "RIFF" &&
              bytes.toString("ascii", 8, 12) === "WEBP"
            ? "webp"
            : null;
      if (!ext) return { error: "Use a JPG, PNG or WebP image." };
      uploaded =
        user.id + "/events/" + draft.id + "/" + crypto.randomUUID() + "." + ext;
      const { error } = await db.storage
        .from("gadar-artwork")
        .upload(uploaded, bytes, {
          contentType: ext === "jpg" ? "image/jpeg" : "image/" + ext,
        });
      if (error)
        return {
          error: "Artwork upload failed. Keep this page open and retry.",
        };
      draft.artworkPath = uploaded;
    }
    const { data, error } = await db.rpc("save_event_draft", {
      p_draft: draft,
      p_revision: revision,
    });
    if (error) {
      if (uploaded) await db.storage.from("gadar-artwork").remove([uploaded]);
      return {
        error:
          "Couldn’t save the draft. Check your connection and retry. If it changed in another tab, reload first.",
      };
    }
    revalidatePath("/dashboard");
    return { version: Number(data), artworkPath: draft.artworkPath };
  } catch (err) {
    if (uploaded) await db.storage.from("gadar-artwork").remove([uploaded]);
    return {
      error:
        err instanceof SyntaxError
          ? "Couldn’t read this draft."
          : err instanceof Error &&
              /^(Check|Choose|Enter|Use|Give|Keep|Invalid)/.test(err.message)
            ? err.message
            : "Couldn’t save. Your edits are still here. Please retry.",
    };
  }
}
export async function loadEditor(id: string) {
  const user = await currentUser();
  if (!user) return { error: "Sign in to open your draft." };
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return { error: "This draft couldn’t be found." };
  const organizer = await organizerFor(user.id);
  if (!organizer) return { error: "Complete your organizer profile first." };
  const db = (await supabase())!;
  const { data, error } = await db
    .from("events")
    .select(
      "editor_draft,editor_revision,artwork_path,status,slug,published_revision",
    )
    .eq("id", id)
    .eq("organizer_id", organizer.id)
    .in("status", ["draft", "published", "postponed", "cancelled"])
    .maybeSingle();
  if (error || !data)
    return { error: "This draft couldn’t be found or you don’t have access." };
  const draft = parseDraft(data.editor_draft);
  let artworkUrl: string | null = null;
  if (draft.artworkPath) {
    const result = await db.storage
      .from("gadar-artwork")
      .createSignedUrl(draft.artworkPath, 3600);
    artworkUrl = result.data?.signedUrl || null;
  }
  return {
    draft,
    version: data.editor_revision,
    artworkUrl,
    status: data.status,
    slug: data.slug,
    publishedRevision: data.published_revision,
  };
}
