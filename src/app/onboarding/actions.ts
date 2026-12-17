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
    const file = form.get("logo");
    if (file instanceof File && file.size) {
      if (file.size > 2 * 1024 * 1024)
        return { error: "Choose a JPG, PNG or WebP image under 2 MB." };
      const data = Buffer.from(await file.arrayBuffer());
      const kind = data
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "png"
        : data[0] === 255 && data[1] === 216 && data[2] === 255
          ? "jpg"
          : data.toString("ascii", 0, 4) === "RIFF" &&
              data.toString("ascii", 8, 12) === "WEBP"
            ? "webp"
            : null;
      if (!kind) return { error: "Choose a JPG, PNG or WebP image." };
      const path = user.id + "/organizer-" + crypto.randomUUID() + "." + kind;
      const result = await db.storage
        .from("gadar-artwork")
        .upload(path, data, {
          contentType: kind === "jpg" ? "image/jpeg" : "image/" + kind,
        });
      if (result.error)
        return {
          error:
            "The image couldn’t upload. Try again or remove it to continue.",
        };
      uploaded = path;
    }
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
