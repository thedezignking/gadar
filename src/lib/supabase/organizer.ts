import { supabase } from "./server";
export async function organizerFor(userId: string) {
  const db = await supabase();
  if (!db) throw new Error("Supabase is not connected.");
  const { data, error } = await db
    .from("organizers")
    .select("id,name,bio,logo_path,website")
    .eq("owner_id", userId)
    .maybeSingle();
  if (error)
    throw new Error("Couldn’t load the organizer profile. Please try again.");
  return data;
}
