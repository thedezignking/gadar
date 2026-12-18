"use server";
import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  bookingReceipt,
  receiptCookie,
  receiptSecret,
} from "@/lib/registration";
import { ticketAdmin, ticketCookie, cookieOptions } from "@/lib/tickets/server";
export type RecoveryState = { message?: string; error?: string };
export async function recoverTickets(
  _: RecoveryState,
  form: FormData,
): Promise<RecoveryState> {
  const email = String(form.get("email") || "")
    .trim()
    .toLowerCase();
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { error: "Enter a valid email address." };
  const db = ticketAdmin(),
    secret = process.env.TICKET_RECOVERY_SECRET;
  if (!db || !secret || secret.length < 32)
    return {
      error:
        "Ticket recovery is temporarily unavailable. Your booking is safe.",
    };
  // Only trust Vercel's injected source header on Vercel. Other hosts share a conservative global limit.
  const source = process.env.VERCEL
    ? (await headers()).get("x-vercel-forwarded-for") || "unknown"
    : "local";
  const key = createHmac("sha256", secret).update(source).digest("hex");
  try {
    const allowed = await db.rpc("allow_ticket_recovery", { p_key: key });
    if (allowed.error)
      return {
        error: "Ticket recovery is temporarily unavailable. Try again later.",
      };
    if (allowed.data) {
      const queued = await db.rpc("queue_ticket_recovery", { p_email: email });
      if (queued.error)
        return {
          error: "Ticket recovery is temporarily unavailable. Try again later.",
        };
    }
  } catch {
    return {
      error: "Ticket recovery is temporarily unavailable. Try again later.",
    };
  }
  return {
    message:
      "If this address has an eligible booking, we’ll email a link to its tickets. Check your inbox and spam folder. Please allow a few minutes before trying again.",
  };
}
export async function openTicketLink(form: FormData) {
  const token = String(form.get("token") || "");
  if (!/^[0-9a-f-]{72}$/.test(token)) redirect("/tickets?expired=1");
  const db = ticketAdmin(),
    receipt = receiptSecret();
  if (!db) redirect("/tickets?expired=1");
  const { data, error } = await db.rpc("redeem_ticket_link", {
    p_token: token,
    p_receipt: receipt.hash,
  });
  if (error || !data) redirect("/tickets?expired=1");
  (await cookies()).set(
    ticketCookie(String(data)),
    receipt.token,
    cookieOptions,
  );
  redirect("/tickets/" + data);
}

export async function openBookingTickets(form: FormData) {
  const id = String(form.get("id") || "");
  const token = (await cookies()).get(receiptCookie(id))?.value || "";
  if (!(await bookingReceipt(id, token))) redirect("/tickets");
  (await cookies()).set(ticketCookie(id), token, cookieOptions);
  redirect("/tickets/" + id);
}
