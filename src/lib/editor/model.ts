import { categories } from "@/lib/events";
export type TicketDraft = {
  id: string;
  name: string;
  description: string;
  paid: boolean;
  price: string;
  quantity: string;
  start: string;
  end: string;
};
export type Draft = {
  id: string;
  title: string;
  category: string;
  description: string;
  start: string;
  end: string;
  timezone: "Africa/Lagos" | "UTC";
  format: "in_person" | "online";
  venue: string;
  address: string;
  onlineInfo: string;
  visibility: "public" | "unlisted";
  feePayer: "" | "organizer" | "attendee";
  artworkPath: string | null;
  artworkFit: "contain" | "cover";
  tickets: TicketDraft[];
};
export type SavedDraft = {
  data: Draft;
  version: number;
  artwork: Blob | null;
  publication?: {
    data: Draft;
    artwork: Blob | null;
    host: string;
    version: number;
    slug: string;
  };
};
export function emptyDraft(id: string): Draft {
  return {
    id,
    title: "",
    category: "",
    description: "",
    start: "",
    end: "",
    timezone: "Africa/Lagos",
    format: "in_person",
    venue: "",
    address: "",
    onlineInfo: "",
    visibility: "public",
    feePayer: "",
    artworkPath: null,
    artworkFit: "contain",
    tickets: [],
  };
}
export function instant(value: string, zone: Draft["timezone"]) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)) return null;
  const parsed = Date.parse(value + (zone === "UTC" ? "Z" : "+01:00"));
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}
export function kobo(price: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(price)) return null;
  const [whole, part = ""] = price.split(".");
  const amount = Number(whole) * 100 + Number(part.padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount <= 100000000000 ? amount : null;
}
export function ticketError(t: TicketDraft, zone: Draft["timezone"]) {
  if (!t.name.trim() || t.name.length > 120)
    return "Give this ticket a name, up to 120 characters.";
  if (
    !/^\d+$/.test(t.quantity) ||
    Number(t.quantity) < 1 ||
    Number(t.quantity) > 1000000
  )
    return "Enter a quantity from 1 to 1,000,000.";
  if (t.paid && (kobo(t.price) === null || kobo(t.price)! <= 0))
    return "Enter a paid ticket price above ₦0, with up to two decimal places.";
  if (t.description.length > 500)
    return "Keep the ticket description under 500 characters.";
  if ((t.start && !instant(t.start, zone)) || (t.end && !instant(t.end, zone)))
    return "Check the ticket sales dates.";
  if (t.start && t.end && t.end <= t.start)
    return "Ticket sales must end after they start.";
  return null;
}
export function ready(d: Draft, hasArt: boolean) {
  const issues: { section: string; message: string }[] = [];
  const add = (section: string, message: string) =>
    issues.push({ section, message });
  if (!hasArt) add("artwork", "Add event artwork.");
  if (!d.title.trim()) add("details", "Give your event a name.");
  if (!d.category) add("details", "Choose a category.");
  if (!d.description.trim()) add("details", "Describe your event.");
  if (!instant(d.start, d.timezone) || !instant(d.end, d.timezone))
    add("schedule", "Choose a start and end date.");
  else if (d.end <= d.start)
    add("schedule", "The event must end after it starts.");
  else if (new Date(instant(d.start, d.timezone)!).getTime() <= Date.now())
    add("schedule", "Choose a future start date.");
  if (d.format === "in_person" && (!d.venue.trim() || !d.address.trim()))
    add("location", "Add the venue and address.");
  if (d.format === "online" && !d.onlineInfo.trim())
    add("location", "Add attendee information for your online event.");
  if (!d.tickets.length) add("tickets", "Add at least one ticket type.");
  for (const t of d.tickets) {
    const error = ticketError(t, d.timezone);
    if (error) add("tickets", error);
    if (t.end && d.end && t.end > d.end)
      add("tickets", "Ticket sales cannot end after the event.");
  }
  if (d.tickets.some((t) => t.paid) && !d.feePayer)
    add("tickets", "Choose who covers processing fees.");
  return issues;
}
export function parseDraft(value: unknown): Draft {
  if (!value || typeof value !== "object") throw Error("Invalid draft.");
  const d = value as Draft;
  const fields = [
    "title",
    "category",
    "description",
    "start",
    "end",
    "venue",
    "address",
    "onlineInfo",
  ] as const;
  if (
    !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(d.id) ||
    fields.some(
      (k) =>
        typeof d[k] !== "string" ||
        d[k].length >
          (k === "description" ? 20000 : k === "title" ? 180 : 1000),
    )
  )
    throw Error("Check the event details.");
  if (
    !["Africa/Lagos", "UTC"].includes(d.timezone) ||
    !["in_person", "online"].includes(d.format) ||
    !["public", "unlisted"].includes(d.visibility) ||
    !["", "organizer", "attendee"].includes(d.feePayer) ||
    !["contain", "cover"].includes(d.artworkFit)
  )
    throw Error("Check the event settings.");
  if (d.category && !categories.slice(1).some((c) => c === d.category))
    throw Error("Choose a valid category.");
  if (d.artworkPath !== null && typeof d.artworkPath !== "string")
    throw Error("Invalid artwork.");
  if (!Array.isArray(d.tickets) || d.tickets.length > 30)
    throw Error("Use up to 30 ticket types.");
  const ids = new Set();
  for (const t of d.tickets) {
    if (
      !t ||
      typeof t.paid !== "boolean" ||
      ["id", "name", "description", "price", "quantity", "start", "end"].some(
        (k) => typeof t[k as keyof TicketDraft] !== "string",
      ) ||
      ids.has(t.id)
    )
      throw Error("Check the ticket details.");
    ids.add(t.id);
    const err = ticketError(t, d.timezone);
    if (err) throw Error(err);
  }
  return {
    ...emptyDraft(d.id),
    ...Object.fromEntries(
      Object.keys(emptyDraft(d.id)).map((k) => [k, d[k as keyof Draft]]),
    ),
  } as Draft;
}
