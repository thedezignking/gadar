"use server";
import { after } from "next/server";
import {
  ticketCookie,
  cookieOptions,
  deliverTicketMail,
} from "@/lib/tickets/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  maxPlaces,
  publicClient,
  receiptCookie,
  receiptSecret,
  ticketAvailability,
  type Availability,
} from "@/lib/registration";

export type RegisterState = {
  error?: string;
  field?: "name" | "email" | "places" | "ticket";
  /** Fresh availability after a sold-out attempt, for recovery options. */
  availability?: Availability[];
  values?: { name: string; email: string; places: number; ticket: string };
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function registerGuest(
  _: RegisterState,
  form: FormData,
): Promise<RegisterState> {
  const slug = String(form.get("slug") || ""),
    ticket = String(form.get("ticket") || ""),
    request = String(form.get("request") || ""),
    name = String(form.get("name") || "").trim(),
    email = String(form.get("email") || "").trim(),
    places = Number(form.get("places"));
  const values = { name, email, places, ticket };
  if (!/^event-[0-9a-f-]{36}$/.test(slug) || !uuid.test(request))
    return { error: "This form expired. Reload the page and try again." };
  if (!uuid.test(ticket))
    return { error: "Choose a ticket.", field: "ticket", values };
  if (!Number.isInteger(places) || places < 1 || places > maxPlaces)
    return {
      error: "Choose between 1 and " + maxPlaces + " places.",
      field: "places",
      values,
    };
  if (!name || name.length > 120)
    return { error: "Enter your full name.", field: "name", values };
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { error: "Enter a valid email address.", field: "email", values };
  const db = publicClient();
  if (!db) return { error: "Registration is unavailable right now.", values };
  const secret = receiptSecret();
  let id: string;
  try {
    const { data, error } = await db.rpc("register_free", {
      p_slug: slug,
      p_ticket: ticket,
      p_places: places,
      p_name: name,
      p_email: email,
      p_request: request,
      p_receipt: secret.hash,
    });
    if (error) {
      const code = error.message.match(/REG_[A-Z_]+/)?.[0];
      if (code === "REG_SOLD_OUT")
        return {
          error:
            places > 1
              ? "There aren’t enough places left for that many people. Choose fewer places or another ticket."
              : "That ticket has just sold out. Choose another ticket if one is available.",
          field: "ticket",
          availability: (await ticketAvailability(slug)) || undefined,
          values,
        };
      if (code === "REG_DUPLICATE")
        return {
          error:
            "This email already has a booking for this event. Each email can book once. Use My tickets to recover your tickets by email.",
          field: "email",
          values,
        };
      if (code === "REG_CLOSED")
        return {
          error: "Registration for this ticket is closed.",
          field: "ticket",
          availability: (await ticketAvailability(slug)) || undefined,
          values,
        };
      if (code === "REG_PAID")
        return {
          error: "Paid tickets aren’t available yet.",
          field: "ticket",
          values,
        };
      if (code === "REG_INVALID")
        return { error: "Check your details and try again.", values };
      return {
        error:
          "We couldn’t confirm your registration. Try again; you won’t be booked twice.",
        values,
      };
    }
    id = String(data);
  } catch {
    // The booking may have committed. The same request id makes a retry safe.
    return {
      error: "We couldn’t reach Gadar. Try again; you won’t be booked twice.",
      values,
    };
  }
  (await cookies()).set(receiptCookie(id), secret.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/bookings/" + id,
    maxAge: 60 * 60 * 24 * 180,
    secure: process.env.NODE_ENV === "production",
  });
  (await cookies()).set(ticketCookie(id), secret.token, cookieOptions);
  after(async () => {
    try {
      await deliverTicketMail(1);
    } catch {
      /* Durable queue retries later. */
    }
  });
  redirect("/bookings/" + id);
}
