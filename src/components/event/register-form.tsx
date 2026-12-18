"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  registerGuest,
  type RegisterState,
} from "@/app/events/[slug]/register/actions";
import type { PublishedEvent } from "@/lib/published-events";

type Availability = { id: string; remaining: number; onSale: boolean };

export default function RegisterForm({
  event,
  availability: initial,
  selected,
  request,
  maxPlaces,
}: {
  event: PublishedEvent;
  availability: Availability[];
  selected?: string;
  /** One id per form load; retries of this submission reuse the booking. */
  request: string;
  maxPlaces: number;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(
    registerGuest,
    {},
  );
  const availability = state.availability || initial;
  const status = (id: string) => availability.find((a) => a.id === id);
  const open = event.tickets.filter((t) => {
    const s = status(t.id);
    return s?.onSale && s.remaining > 0;
  });
  const [ticket, setTicket] = useState(
    state.values?.ticket ||
      open.find((t) => t.id === selected)?.id ||
      open[0]?.id ||
      "",
  );
  const left = status(ticket)?.remaining || 0;
  const most = Math.max(1, Math.min(maxPlaces, left));
  const [places, setPlaces] = useState(
    Math.min(state.values?.places || 1, most),
  );
  const invalid = (f: RegisterState["field"]) =>
    state.field === f
      ? { "aria-invalid": true, "aria-describedby": "register-error" }
      : {};
  if (!open.length)
    return (
      <div className="space-y-4">
        <p role="status" className="font-semibold">
          No tickets are available right now.
        </p>
        <p className="text-muted-foreground">
          Every ticket is sold out or outside its sales window.
        </p>
        <Link className="text-primary underline" href={"/events/" + event.slug}>
          Back to the event
        </Link>
        <Link className="block text-primary underline" href="/#explore">
          Discover other events
        </Link>
      </div>
    );
  return (
    <form action={action} className="space-y-6" noValidate>
      <input type="hidden" name="slug" value={event.slug} />
      <input type="hidden" name="request" value={request} />
      <fieldset className="space-y-3" {...invalid("ticket")}>
        <legend className="mb-2 font-semibold">Choose a ticket</legend>
        {event.tickets.map((t) => {
          const s = status(t.id);
          const available = !!s?.onSale && s.remaining > 0;
          return (
            <label
              className="tier"
              key={t.id}
              aria-disabled={!available || undefined}
              style={available ? undefined : { opacity: 0.6 }}
            >
              <input
                type="radio"
                name="ticket"
                value={t.id}
                checked={ticket === t.id}
                disabled={!available}
                onChange={() => {
                  setTicket(t.id);
                  setPlaces((p) =>
                    Math.max(1, Math.min(p, maxPlaces, s?.remaining || 1)),
                  );
                }}
              />
              <span>
                {t.name}
                <small>
                  {!s
                    ? "Unavailable"
                    : s.remaining <= 0
                      ? "Sold out"
                      : !s.onSale
                        ? "Not on sale now"
                        : s.remaining <= 10
                          ? s.remaining +
                            (s.remaining === 1 ? " place left" : " places left")
                          : t.description}
                </small>
              </span>
              <strong>Free</strong>
            </label>
          );
        })}
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="places">Places</Label>
        <select
          id="places"
          name="places"
          value={places}
          onChange={(e) => setPlaces(Number(e.target.value))}
          className="h-12 w-full rounded-control border border-input bg-transparent px-4"
          {...invalid("places")}
        >
          {Array.from({ length: most }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1} {i ? "places" : "place"}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">
          Up to {maxPlaces} places per booking, all under one name.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          maxLength={120}
          required
          defaultValue={state.values?.name}
          {...invalid("name")}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          defaultValue={state.values?.email}
          {...invalid("email")}
        />
        <p className="text-sm text-muted-foreground">
          One booking per email for this event. No account needed.
        </p>
      </div>
      {state.error && (
        <p
          id="register-error"
          role="alert"
          className="flex gap-2 rounded-control bg-destructive/10 p-4 text-sm text-destructive"
        >
          <WarningCircleIcon size={20} className="shrink-0" />
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Confirm free registration
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Free · No payment needed
      </p>
    </form>
  );
}
