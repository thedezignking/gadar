"use server";
import { requireUser, supabase } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
export async function deleteDraft(id: string) {
  await requireUser("/dashboard");
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return { error: "This draft couldn’t be found." };
  const db = (await supabase())!;
  try {
    const { data, error } = await db
      .from("events")
      .delete()
      .eq("id", id)
      .eq("status", "draft")
      .select("id");
    if (error || !data?.length)
      return {
        error:
          "This draft couldn’t be deleted. It may have changed. Refresh and try again.",
      };
  } catch {
    return { error: "Check your connection and try again." };
  }
  revalidatePath("/dashboard");
  return { error: null };
}
