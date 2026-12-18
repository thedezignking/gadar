"use server";
import { after } from "next/server";
import { currentUser, supabase } from "@/lib/supabase/server";
import { uuid, type AttendeePage } from "@/lib/attendees/model";
import { deliverHelperMail } from "@/lib/tickets/server";
export type Helper = {
  id: string;
  email: string;
  status: string;
  expiresAt: string;
  sent: boolean;
};
export type Assignment = {
  id: string;
  event: string;
  title: string;
  eventStatus: string;
  status: string;
  expiresAt: string;
};
export async function helpers(
  event: string,
  email: string | null = null,
  revoke: string | null = null,
): Promise<Helper[] | { error: string }> {
  if (
    !uuid.test(event) ||
    (revoke && !uuid.test(revoke)) ||
    (email &&
      (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) ||
    !(await currentUser())
  )
    return { error: "Check the email address and sign in again if needed." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("manage_helpers", {
    p_event: event,
    p_email: email,
    p_revoke: revoke,
  });
  if (error)
    return {
      error:
        "Couldn’t update helpers. Check event status and your access, then retry.",
    };
  if (email)
    after(async () => {
      try {
        await deliverHelperMail(1);
      } catch {}
    });
  return data as Helper[];
}
export async function assignments(
  accept: string | null = null,
): Promise<Assignment[] | { error: string }> {
  if ((accept && !uuid.test(accept)) || !(await currentUser()))
    return { error: "Sign in with your invited email address." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("my_checkin_events", {
    p_accept: accept,
  });
  return error
    ? {
        error:
          "Invitation unavailable. Verify your email, check the invited account or ask the owner for a new invitation.",
      }
    : (data as Assignment[]);
}
export async function doorAttendees(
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
    return { error: "Sign in to open your assigned check-in." };
  const db = (await supabase())!;
  const { data, error } = await db.rpc("door_attendees", {
    p_event: id,
    p_search: search,
    p_after: after,
  });
  return error
    ? {
        error:
          "Check-in access unavailable or revoked. Contact the event owner.",
      }
    : (data as AttendeePage);
}
