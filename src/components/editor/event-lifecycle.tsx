"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { stopEvent, reviewEventChange } from "@/app/dashboard/manage-actions";
export default function EventLifecycle({
  id,
  revision,
  status,
  onDone,
}: {
  id: string;
  revision: number;
  status: string;
  onDone: () => void;
}) {
  const [action, setAction] = useState<"cancelled" | "postponed" | null>(null),
    [count, setCount] = useState<number | null>(null),
    [error, setError] = useState(""),
    [pending, start] = useTransition();
  return (
    <section className="manage-panel">
      <h2>Event status</h2>
      <p>
        Published history and bookings are retained. Cancellation is final.
        Postponement pauses registration and admission; rescheduling support
        will follow.
      </p>
      <div className="flex flex-wrap gap-3 mt-4">
        {status === "published" && (
          <Button variant="secondary" onClick={() => open("postponed")}>
            Postpone event
          </Button>
        )}
        <Button variant="secondary" onClick={() => open("cancelled")}>
          Cancel event
        </Button>
      </div>
      <Dialog
        open={!!action}
        onOpenChange={(v) => {
          if (!v && !pending) setAction(null);
        }}
      >
        <DialogContent className="p-6 sm:max-w-lg">
          <DialogTitle>
            {action === "cancelled"
              ? "Cancel this event?"
              : "Postpone this event?"}
          </DialogTitle>
          <DialogDescription>
            Registration and admission will stop. The public page will show the
            new status and existing bookings will remain.
          </DialogDescription>
          <p>
            {count === null
              ? "Loading notification preview…"
              : `${count} booking email${count === 1 ? "" : "s"} will be queued.`}
          </p>
          <div className="rounded-control border p-4">
            <strong>
              Event {action === "cancelled" ? "cancelled" : "postponed"}
            </strong>
            <p>
              Registration and admission are stopped. Keep your booking for your
              records. The email links to the current event page.
            </p>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="flex gap-3">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => setAction(null)}
            >
              Keep event
            </Button>
            <Button
              disabled={count === null}
              loading={pending}
              onClick={() =>
                start(async () => {
                  const result = await stopEvent(id, revision, action!);
                  if ("error" in result)
                    setError(result.error || "Couldn’t change event status.");
                  else {
                    setAction(null);
                    onDone();
                  }
                })
              }
            >
              {action === "cancelled"
                ? "Cancel and notify guests"
                : "Postpone and notify guests"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
  async function open(next: "cancelled" | "postponed") {
    setAction(next);
    setCount(null);
    setError("");
    try {
      const r = await reviewEventChange(id, revision);
      if ("error" in r) setError(r.error);
      else setCount(r.recipients);
    } catch {
      setError("Couldn’t load the notification preview. Try again.");
    }
  }
}
