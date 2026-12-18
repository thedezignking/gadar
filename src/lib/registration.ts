import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/supabase/config";

/** Most places one free booking may take. Approved 17 December 2026. */
export const maxPlaces = 5;

export type Availability = { id: string; remaining: number; onSale: boolean };

export type Receipt = {
  id: string;
  fullName: string;
  email: string;
  places: number;
  status: "confirmed" | "cancelled";
  createdAt: string;
  tickets: import("@/lib/tickets/server").IssuedTicket[];
  ticket: string;
  event: {
    slug: string;
    status: string;
    title: string;
    start: string;
    end: string;
    timezone: "Africa/Lagos" | "UTC";
    format: "in_person" | "online";
    venue: string;
    address: string;
    host: string;
  };
};

// Guests never sign in, so registration runs with the publishable key and no session.
export function publicClient() {
  const env = config();
  if (!env) return null;
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function ticketAvailability(
  slug: string,
): Promise<Availability[] | null> {
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db.rpc("ticket_availability", {
    p_slug: slug,
  });
  return error ? null : (data as Availability[]);
}

/** A new receipt secret: the token goes to the guest, only its hash is stored. */
export function receiptSecret() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashReceipt(token) };
}
export function hashReceipt(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
/** Each booking's receipt cookie is scoped to its own page. */
export const receiptCookie = (id: string) => "gadar-booking-" + id;

export async function bookingReceipt(
  id: string,
  token: string,
): Promise<Receipt | null> {
  const db = publicClient();
  if (!db || !/^[0-9a-f-]{36}$/.test(id) || !token) return null;
  const { data, error } = await db.rpc("booking_receipt", {
    p_id: id,
    p_receipt: hashReceipt(token),
  });
  if (error) throw Error("The booking couldn’t load.");
  return (data as Receipt) || null;
}
