"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase/server";
import { destination } from "@/lib/supabase/config";
export async function completeOnboarding(
  _: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  const name = String(form.get("name") || "").trim(),
    full = String(form.get("full_name") || "").trim(),
    bio = String(form.get("bio") || "").trim();
  if (
    !full ||
    !name ||
    full.length > 160 ||
    name.length > 160 ||
    bio.length > 500
  )
    return {
      error:
        "Enter both names, up to 160 characters each, and keep your introduction under 500 characters.",
    };
  const db = await supabase();
  if (!db)
    return {
      error: "Your organizer profile can be saved once Supabase is connected.",
    };
  let uploaded: string | undefined;
  try {
    const {
      data: { user },
      error,
    } = await db.auth.getUser();
    if (error || !user)
      return {
        error: "Your session has expired. Log in again to save your profile.",
      };
    const logo = await uploadLogo(db, user.id, form.get("logo"));
    if (logo.error) return { error: logo.error };
    uploaded = logo.path;
    const result = await db.rpc("complete_onboarding", {
      p_full_name: full,
      p_name: name,
      p_bio: bio || null,
      p_logo_path: uploaded || null,
    });
    if (result.error) {
      if (uploaded) await db.storage.from("gadar-artwork").remove([uploaded]);
      return {
        error:
          "Your profile couldn’t be saved. Your details are still here. Please try again.",
      };
    }
    // Repeated submissions may have reused an existing organizer instead.
    if (uploaded) {
      const { data } = await db
        .from("organizers")
        .select("logo_path")
        .eq("owner_id", user.id)
        .maybeSingle();
      if (data && data.logo_path !== uploaded)
        await db.storage.from("gadar-artwork").remove([uploaded]);
    }
  } catch {
    return {
      error:
        "Couldn’t reach the organizer service. Your details are still here. Please try again.",
    };
  }
  revalidatePath("/dashboard");
  redirect(destination(form.get("next")));
}

import { uploadLogo } from "@/lib/supabase/logo";
