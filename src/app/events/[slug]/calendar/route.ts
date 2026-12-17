import { lookup, details } from "@/lib/event-details";
import { dayMs } from "@/lib/events";

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}
function escapeText(text: string) {
  return text
    .replaceAll("\\", "\\\\")
    .replaceAll(",", "\\,")
    .replaceAll(";", "\\;")
    .replace(/\r?\n/g, "\\n");
}
function fold(line: string) {
  let result = "",
    size = 0;
  for (const letter of line) {
    const len = Buffer.byteLength(letter);
    if (size + len > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += letter;
    size += len;
  }
  return result;
}
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const e = lookup((await params).slug);
  if (!e) return new Response("Event not found", { status: 404 });
  const start = new Date(e.date * dayMs + (e.minutes - 60) * 60000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gadar//Demo events//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "-" + e.date + "@gadar.invalid",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(start),
    "SUMMARY:" + escapeText("[Demo] " + e.title),
    "LOCATION:" + escapeText(details(e).address),
    "DESCRIPTION:" +
      escapeText(
        "Gadar demo event. No booking has been made. " + e.description,
      ),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="' + e.id + '.ics"',
    },
  });
}
