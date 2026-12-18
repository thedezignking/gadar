import { attendees } from "@/app/dashboard/attendee-actions";
import { attendeeCSV } from "@/lib/attendees/model";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const first = await attendees(id);
  if ("error" in first) return new Response("Not available", { status: 403 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        controller.enqueue(
          encoder.encode(
            "\uFEFFTicket ID,Booking ID,Full name,Email,Ticket type,Place,Kind,Booking status,Registered at,Checked in at\r\n",
          ),
        );
        let page = first;
        while (true) {
          for (const row of page.rows)
            controller.enqueue(encoder.encode(attendeeCSV(row)));
          if (page.rows.length < 100) break;
          const next = await attendees(id, "", page.rows.at(-1)!.id);
          if ("error" in next) throw Error("Export interrupted");
          page = next;
        }
        controller.close();
      } catch {
        controller.error(Error("Export interrupted; retry the download."));
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="gadar-attendees-${id}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
