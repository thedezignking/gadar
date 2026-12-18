"use server";

import { revalidatePath } from "next/cache";
import { currentUser, supabase } from "@/lib/supabase/server";
import { uploadLogo } from "@/lib/supabase/logo";

export async function saveSettings(form: FormData) {
  const user = await currentUser();
  const db = await supabase();
  if (!user || !db) return { error: "Sign in again to save changes." };
  const value = (field: string) => String(form.get(field) ?? "").trim();
  const name = value("name");
  if (!name || name.length > 160)
    return { error: "Enter a name up to 160 characters." };
  const failure = { error: "Couldn’t save changes. Refresh and try again." };
  if (value("section") === "personal") {
    const result = await db
      .from("profiles")
      .update({ full_name: name })
      .eq("id", user.id)
      .select("id")
      .single();
    if (result.error) return failure;
  } else if (value("section") === "organizer") {
    const bio = value("bio"),
      website = value("website");
    if (bio.length > 500)
      return { error: "Keep your bio under 501 characters." };
    if (
      website &&
      (website.length > 500 ||
        !URL.canParse(website) ||
        !/^https?:\/\//i.test(website))
    )
      return { error: "Enter a website starting with https:// or http://." };
    const upload = await uploadLogo(db, user.id, form.get("logo"));
    if (upload.error) return { error: upload.error };
    const result = await db
      .from("organizers")
      .update({
        name,
        bio: bio || null,
        website: website || null,
        logo_path:
          upload.path ?? (value("remove") === "yes" ? null : undefined),
      })
      .eq("owner_id", user.id)
      .select("id")
      .single();
    if (result.error) {
      if (upload.path && result.status >= 400 && result.status < 500)
        await db.storage.from("gadar-artwork").remove([upload.path]);
      return failure;
    }
  } else return failure;
  revalidatePath("/dashboard", "layout");
  return { error: null };
}
