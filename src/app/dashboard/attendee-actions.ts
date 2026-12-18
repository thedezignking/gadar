"use server";
import { currentUser, supabase } from "@/lib/supabase/server";
import {
  uuid,
  parseQR,
  type AttendeePage,
  type Admission,
} from "@/lib/attendees/model";
export async function attendees(
  id: string,
  search = "",
  after: string | null = null,
): Promise<AttendeePage | { error: string }> {
  if (
    !uuid.test(id) ||
    search.length > 120 ||
    (after && !uuid.test(after)) ||
    !(await currentUser())
  )
    return { error: "Sign in to view this event’s attendees." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("attendee_page", {
    p_event: id,
    p_search: search,
    p_after: after,
  });
  return error
    ? { error: "Attendees couldn’t load. Check your access and try again." }
    : (data as AttendeePage);
}
export async function admit(
  id: string,
  input: string,
  request: string,
  manual = false,
): Promise<Admission> {
  if (!uuid.test(id) || !uuid.test(request) || !(await currentUser()))
    return { status: "uncertain" };
  const parsed = manual
    ? uuid.test(input)
      ? { ticket: input, barcode: null }
      : null
    : parseQR(input);
  if (!parsed) return { status: "invalid" };
  try {
    const db = (await supabase())!;
    const { data, error } = await db.rpc("admit_ticket", {
      p_event: id,
      p_ticket: parsed.ticket,
      p_barcode: parsed.barcode,
      p_request: request,
    });
    return error
      ? {
          status: error.message.includes("Event unavailable")
            ? "denied"
            : "uncertain",
        }
      : (data as Admission);
  } catch {
    return { status: "uncertain" };
  }
}
