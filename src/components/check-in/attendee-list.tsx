"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { doorAttendees } from "@/app/check-in/actions";
import { attendees } from "@/app/dashboard/attendee-actions";
import type { Attendee, AttendeePage } from "@/lib/attendees/model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { MagnifyingGlassIcon, UsersThreeIcon } from "@phosphor-icons/react";
export default function AttendeeList({
  id,
  door = false,
  restricted = false,
  onAdmit,
  refresh = 0,
}: {
  id: string;
  door?: boolean;
  restricted?: boolean;
  onAdmit?: (row: Attendee) => void;
  refresh?: number;
}) {
  const [data, setData] = useState<AttendeePage | null>(null),
    [query, setQuery] = useState(""),
    [search, setSearch] = useState(""),
    [error, setError] = useState(""),
    [reload, setReload] = useState(0),
    [more, setMore] = useState(false);
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    let active = true;
    (restricted ? doorAttendees : attendees)(id, search)
      .then((r) => {
        if (!active) return;
        if ("error" in r) setError(r.error);
        else {
          setData(r);
          setError("");
        }
      })
      .catch(() => active && setError("Attendees couldn’t load."));
    return () => {
      active = false;
    };
  }, [id, search, reload, refresh, restricted]);
  return (
    <section className="manage-panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>{door ? "Manual lookup" : "Attendees"}</h2>
        <Button variant="secondary" onClick={() => setReload(reload + 1)}>
          Refresh
        </Button>
      </div>
      {data && !restricted && (
        <p>
          <strong>{data.places}</strong> confirmed places ·{" "}
          <strong>{data.attended}</strong> admitted · {data.bookings}{" "}
          {data.bookings === 1 ? "booking" : "bookings"}
        </p>
      )}
      {restricted && data && (
        <p>
          {data.attended} admitted. Search at least two characters to look up a
          guest.
        </p>
      )}
      {!door && !restricted && (
        <div className="flex flex-wrap gap-4">
          <Link
            className="text-primary underline"
            href={`/dashboard/events/${id}/check-in`}
          >
            Open check-in
          </Link>
          <a
            className="text-primary underline"
            href={`/dashboard/events/${id}/attendees.csv`}
          >
            Export all attendees (CSV)
          </a>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setData(null);
          setSearch(query.trim());
          setReload(reload + 1);
        }}
      >
        <Input
          aria-label="Search attendees"
          placeholder="Name, email or ticket reference"
          value={query}
          maxLength={120}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Loading attendees…</p>
      ) : !data.rows.length ? (
        search ? (
          <EmptyState
            inset
            art={<MagnifyingGlassIcon size={48} weight="duotone" aria-hidden />}
            title="No matching attendees"
          >
            Try another name, email or ticket reference.
          </EmptyState>
        ) : (
          <EmptyState
            inset
            art={<UsersThreeIcon size={56} weight="duotone" aria-hidden />}
            title="No guests yet"
          >
            {door
              ? "Guests appear here as soon as they register."
              : "Share your event page. Guests appear here as soon as they register."}
          </EmptyState>
        )
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {data.matched} matching tickets · One row per place
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2">Guest</th>
                  <th className="p-2">Ticket</th>
                  <th className="p-2">Admission</th>
                  {door && <th className="p-2">Action</th>}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-2">
                      <strong className="block">{r.name}</strong>
                      {r.email}
                    </td>
                    <td className="p-2">
                      {r.ticket} · {r.ordinal}/{r.places}
                      <small className="block">
                        {r.id.slice(0, 8).toUpperCase()} ·{" "}
                        {!restricted && <>{r.kind} · </>}
                        {r.status}
                      </small>
                    </td>
                    <td className="p-2">
                      {r.checkedInAt
                        ? new Date(r.checkedInAt).toLocaleString("en-GB", {
                            timeZone: "Africa/Lagos",
                            dateStyle: "short",
                            timeStyle: "medium",
                          }) + " WAT"
                        : "Not admitted"}
                    </td>
                    {door && (
                      <td className="p-2">
                        <Button
                          variant="secondary"
                          disabled={
                            data.status !== "published" ||
                            r.status !== "confirmed"
                          }
                          onClick={() => onAdmit?.(r)}
                        >
                          {r.checkedInAt ? "Check status" : "Review admission"}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.rows.length < data.matched && (
            <Button
              variant="secondary"
              loading={more}
              onClick={async () => {
                setMore(true);
                const expected = generation.current;
                try {
                  const next = await (restricted ? doorAttendees : attendees)(
                    id,
                    search,
                    data.rows.at(-1)?.id,
                  );
                  if (generation.current !== expected) return;
                  if ("error" in next) setError(next.error);
                  else setData({ ...next, rows: [...data.rows, ...next.rows] });
                } catch {
                  setError("Couldn’t load more attendees.");
                } finally {
                  setMore(false);
                }
              }}
            >
              Load more
            </Button>
          )}
        </>
      )}
    </section>
  );
}
