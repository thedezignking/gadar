import "server-only";
import { createClient } from "@supabase/supabase-js";
import QRCode from "qrcode";
import { config } from "@/lib/supabase/config";
export function ticketAdmin() {
  const env = config(),
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return env && key
    ? createClient(env.url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
}
export const ticketCookie = (id: string) => "gadar-tickets-" + id;
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
  secure: process.env.NODE_ENV === "production",
};
export type IssuedTicket = { id: string; ordinal: number; barcode: string };
export const qrPayload = (ticket: IssuedTicket) =>
  "gadar:ticket:" + ticket.id + ":" + ticket.barcode;
export const ticketQR = (ticket: IssuedTicket) =>
  QRCode.toDataURL(qrPayload(ticket), {
    width: 360,
    margin: 4,
    errorCorrectionLevel: "M",
  });

type Mail = {
  id: string;
  lease: string;
  token: string;
  email: string;
  name: string;
  title: string;
  tickets: IssuedTicket[];
  kind?: "tickets" | "change" | "cancelled" | "postponed";
  notice?: {
    title: string;
    slug: string;
    changes?: { field: string; before: string; after: string }[];
  };
};
/** Durable DB lease + stable provider idempotency key. No credentials or mail bodies are logged. */
export async function deliverTicketMail(limit = 5) {
  const db = ticketAdmin(),
    apiKey = process.env.RESEND_API_KEY,
    from = process.env.TICKET_EMAIL_FROM,
    origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (!db || !apiKey || !from || !origin) return { configured: false, sent: 0 };
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const claim = await db.rpc("claim_ticket_mail");
    if (claim.error) throw Error("Ticket delivery queue unavailable");
    const mail = claim.data as Mail | null;
    if (!mail) break;
    let provider: string | null = null;
    try {
      const link = new URL("/tickets/recover", origin);
      link.searchParams.set("token", mail.token);
      const attachments = await Promise.all(
        (mail.kind && mail.kind !== "tickets" ? [] : mail.tickets).map(
          async (t) => ({
            filename: "Gadar-ticket-" + t.ordinal + ".png",
            content: (await ticketQR(t)).split(",")[1],
          }),
        ),
      );
      const notification = mail.kind && mail.kind !== "tickets";
      const subject = notification
        ? mail.kind === "change"
          ? "Event details changed"
          : mail.kind === "cancelled"
            ? "Event cancelled"
            : "Event postponed"
        : "Your Gadar tickets";
      const noticeText = notification
        ? `Hello ${mail.name},\n\n${mail.notice?.title || mail.title}: ${subject.toLowerCase()}.\n\n${(mail.notice?.changes || []).map((c) => `${c.field}: ${c.before || "—"} → ${c.after || "—"}`).join("\n")}\n\n${mail.kind === "change" ? "Your existing tickets keep the same identities. Check the updated details before travelling." : "Registration and admission are stopped. Keep your booking for your records."}\n\nCurrent event details: ${new URL("/events/" + mail.notice?.slug, origin)}\n\nGadar · Good things happen together.`
        : null;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
          "Idempotency-Key": "ticket-mail/" + mail.id,
        },
        body: JSON.stringify({
          from,
          to: [mail.email],
          subject,
          text:
            noticeText ||
            `Hello ${mail.name},\n\nHere are your tickets for ${mail.title}. Each attached QR is one place. Keep them private. Check the current event status before travelling; cancelled or postponed events cannot admit guests.\n\nOpen your tickets and current event details: ${link.toString()}\n\nThis link can be opened once within 24 hours. Request another at ${new URL("/tickets", origin)}. Present each QR once at the event’s online check-in.\n\nGadar · Good things happen together.`,
          attachments,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok)
        provider = String((await response.json()).id || "") || null;
    } catch {
      /* Persist a retry without leaking provider responses or ticket credentials. */
    }
    const done = await db.rpc("finish_ticket_mail", {
      p_id: mail.id,
      p_lease: mail.lease,
      p_provider: provider,
    });
    if (done.error) throw Error("Ticket delivery status unavailable");
    if (provider) sent++;
  }
  return { configured: true, sent };
}

type HelperMail = {
  id: string;
  version: number;
  lease: string;
  email: string;
  title: string;
};
export async function deliverHelperMail(limit = 5) {
  const db = ticketAdmin(),
    key = process.env.RESEND_API_KEY,
    from = process.env.TICKET_EMAIL_FROM,
    origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (!db || !key || !from || !origin) return { configured: false, sent: 0 };
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const claim = await db.rpc("claim_helper_mail");
    if (claim.error) throw Error("Helper invitation queue unavailable");
    const mail = claim.data as HelperMail | null;
    if (!mail) break;
    let provider: string | null = null;
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "Idempotency-Key": "helper-invite/" + mail.id + "/" + mail.version,
        },
        body: JSON.stringify({
          from,
          to: [mail.email],
          subject: "You’re invited to help with check-in",
          text: `You’ve been invited to help with check-in for ${mail.title}.\n\nSign in or create an account with this email address, then accept the invitation: ${new URL("/check-in", origin)}\n\nInvitations expire in seven days. You can scan and look up guests for this event only. Event editing, exports, finances and helper management remain with the owner. Access can be revoked.\n\nGadar · Good things happen together.`,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok)
        provider = String((await response.json()).id || "") || null;
    } catch {}
    const done = await db.rpc("finish_helper_mail", {
      p_id: mail.id,
      p_version: mail.version,
      p_lease: mail.lease,
      p_provider: provider,
    });
    if (done.error) throw Error("Helper invitation status unavailable");
    if (provider) sent++;
  }
  return { configured: true, sent };
}
