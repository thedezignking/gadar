export type OrganizerIdentity = {
  name: string;
  fullName: string;
  email: string;
  bio: string;
  website?: string;
  logo: string | null;
};
export type OrganizerEvent = {
  id: string;
  title: string;
  slug: string | null;
  status: string;
  starts_at: string | null;
  location: string | null;
  artwork: string | null;
  /** Published, with saved edits not yet applied to the live page. */
  changes?: boolean;
};
export const eventStatuses = [
  "All events",
  "Published",
  "Draft",
  "Postponed",
  "Cancelled",
  "Ended",
] as const;
export function eventDate(value: string | null) {
  return value
    ? new Date(value).toLocaleString("en-GB", {
        timeZone: "Africa/Lagos",
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }) + " WAT"
    : "Date not set";
}
export function eventCounts(events: OrganizerEvent[]) {
  return {
    upcoming: events.filter(
      (e) =>
        e.status === "published" &&
        !!e.starts_at &&
        new Date(e.starts_at).getTime() > Date.now(),
    ).length,
    drafts: events.filter((e) => e.status === "draft").length,
    past: events.filter(
      (e) =>
        e.status === "ended" ||
        (e.status === "published" &&
          !!e.starts_at &&
          new Date(e.starts_at).getTime() <= Date.now()),
    ).length,
  };
}
