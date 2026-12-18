import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function uploadLogo(
  db: SupabaseClient,
  userId: string,
  file: FormDataEntryValue | null,
): Promise<{ path?: string; error?: string }> {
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
    const path = userId + "/organizer-" + crypto.randomUUID() + "." + kind;
    const result = await db.storage.from("gadar-artwork").upload(path, data, {
      contentType: kind === "jpg" ? "image/jpeg" : "image/" + kind,
    });
    if (result.error)
      return {
        error: "The image couldn’t upload. Try again or remove it to continue.",
      };
    return { path };
  }
  return {};
}
