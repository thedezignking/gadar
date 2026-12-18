"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ticketError, type TicketDraft, type Draft } from "@/lib/editor/model";
export default function TicketForm({
  ticket,
  timezone,
  save,
  cancel,
}: {
  ticket: TicketDraft | null;
  timezone: Draft["timezone"];
  save: (t: TicketDraft) => void;
  cancel: () => void;
}) {
  const [value, set] = useState<TicketDraft>(
    ticket || {
      id: crypto.randomUUID(),
      name: "",
      description: "",
      paid: false,
      price: "",
      quantity: "",
      start: "",
      end: "",
    },
  );
  const [error, setError] = useState("");
  function patch(p: Partial<TicketDraft>) {
    set({ ...value, ...p });
    setError("");
  }
  return (
    <form
      className="ticket-form"
      onSubmit={(e) => {
        e.preventDefault();
        const err = ticketError(value, timezone);
        if (err) {
          setError(err);
          return;
        }
        save({ ...value, name: value.name.trim() });
      }}
    >
      <div className="editor-segment" role="group" aria-label="Ticket price">
        {[false, true].map((paid) => (
          <button
            type="button"
            key={String(paid)}
            aria-pressed={value.paid === paid}
            onClick={() => patch({ paid })}
          >
            {paid ? "Paid" : "Free"}
          </button>
        ))}
      </div>
      <label>
        Ticket name
        <Input
          required
          maxLength={120}
          value={value.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder="General admission"
        />
      </label>
      <label>
        Description <small>Optional</small>
        <Textarea
          maxLength={500}
          value={value.description}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </label>
      <div className="editor-pair">
        {value.paid && (
          <label>
            Price (₦)
            <Input
              type="number"
              min="0.01"
              step="0.01"
              required
              value={value.price}
              onChange={(e) => patch({ price: e.target.value })}
            />
          </label>
        )}
        <label>
          Available quantity
          <Input
            type="number"
            min="1"
            max="1000000"
            step="1"
            required
            value={value.quantity}
            onChange={(e) => patch({ quantity: e.target.value })}
          />
        </label>
      </div>
      <p className="text-sm text-muted-foreground">
        Sales window (optional) · {timezone === "Africa/Lagos" ? "WAT" : "UTC"}
      </p>
      <label>
        Sales start
        <Input
          type="datetime-local"
          value={value.start}
          onChange={(e) => patch({ start: e.target.value })}
        />
      </label>
      <label>
        Sales end
        <Input
          type="datetime-local"
          value={value.end}
          onChange={(e) => patch({ end: e.target.value })}
        />
      </label>
      {value.paid && (
        <p className="editor-hint">
          You can save paid tickets now. Payment collection must be connected
          before publishing them.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={cancel}>
          Cancel
        </Button>
        <Button type="submit">{ticket ? "Save ticket" : "Add ticket"}</Button>
      </div>
    </form>
  );
}
