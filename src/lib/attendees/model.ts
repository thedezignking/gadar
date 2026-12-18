export type Attendee = {
  id: string;
  booking: string;
  name: string;
  email: string;
  ticket: string;
  ordinal: number;
  places: number;
  kind: string;
  status: string;
  registeredAt: string;
  checkedInAt: string | null;
};
export type AttendeePage = {
  title: string;
  status: string;
  bookings: number;
  places: number;
  attended: number;
  matched: number;
  rows: Attendee[];
};
export type Admission = {
  status:
    | "admitted"
    | "duplicate"
    | "invalid"
    | "wrong_event"
    | "closed"
    | "inactive"
    | "uncertain"
    | "denied";
  checkedInAt?: string;
  name?: string;
};
export const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function parseQR(value: string) {
  const m = /^gadar:ticket:([0-9a-f-]{36}):([0-9a-f-]{72})$/.exec(value.trim());
  return m && uuid.test(m[1]) ? { ticket: m[1], barcode: m[2] } : null;
}
export function csvCell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function attendeeCSV(row: Attendee) {
  return (
    [
      row.id,
      row.booking,
      row.name,
      row.email,
      row.ticket,
      row.ordinal,
      row.kind,
      row.status,
      row.registeredAt,
      row.checkedInAt || "",
    ]
      .map(csvCell)
      .join(",") + "\r\n"
  );
}
