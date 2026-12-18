import { timingSafeEqual } from "node:crypto";
import { deliverTicketMail, deliverHelperMail } from "@/lib/tickets/server";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from("Bearer " + (secret || ""));
  const supplied = Buffer.from(request.headers.get("authorization") || "");
  if (
    !secret ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  )
    return new Response("Unauthorized", { status: 401 });
  try {
    const tickets = await deliverTicketMail(5);
    const helpers = await deliverHelperMail(5);
    return Response.json({
      configured: tickets.configured && helpers.configured,
      sent: tickets.sent + helpers.sent,
      helperInvites: helpers.sent,
    });
  } catch {
    return Response.json({ error: "Delivery unavailable" }, { status: 503 });
  }
}
