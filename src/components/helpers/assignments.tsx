"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { assignments, type Assignment } from "@/app/check-in/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DoorOpenIcon } from "@phosphor-icons/react";
export default function Assignments({ initial }: { initial: Assignment[] }) {
  const [rows, setRows] = useState(initial),
    [error, setError] = useState(""),
    [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {!rows.length && (
        <EmptyState
          art={<DoorOpenIcon size={64} weight="duotone" aria-hidden />}
          title="No check-in events yet"
        >
          When an organizer invites you to help at the door, the event appears
          here. Check that you signed in with the invited email.
        </EmptyState>
      )}
      {error && <p role="alert">{error}</p>}
      {rows.map((r) => (
        <section key={r.id} className="ticket-panel space-y-3">
          <h2 className="text-section">{r.title}</h2>
          <p>
            {r.status} · Event {r.eventStatus}
          </p>
          {r.status === "pending" ? (
            <>
              <p>
                You’ll be able to scan and look up guests for this event. Event
                editing, exports and finances stay with the owner.
              </p>
              <Button
                loading={pending}
                onClick={() =>
                  start(async () => {
                    try {
                      const result = await assignments(r.id);
                      if ("error" in result) setError(result.error);
                      else {
                        setRows(result);
                        setError("");
                      }
                    } catch {
                      setError(
                        "Couldn’t accept. Refresh and check the invitation.",
                      );
                    }
                  })
                }
              >
                Accept invitation
              </Button>
            </>
          ) : (
            <Link
              className="text-primary underline"
              href={"/check-in/events/" + r.event}
            >
              Open check-in
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}
