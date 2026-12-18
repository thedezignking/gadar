"use client";
import { useState } from "react";
import {
  ArrowRightIcon,
  HeartIcon,
  TicketIcon,
  CheckIcon,
  SlidersHorizontalIcon,
  CursorClickIcon,
  TextboxIcon,
  SealCheckIcon,
} from "@phosphor-icons/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { Switch } from "./ui/switch";
import { Status } from "./ui/status";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "./ui/dialog";

function Panel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof TicketIcon;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-panel border bg-card p-5 sm:p-7">
      <h2 className="mb-5 flex items-center gap-3 text-section">
        <Icon weight="duotone" size={26} className="text-plum" aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}
const types = ["General admission", "Early bird", "VIP"];
export function Examples() {
  const [saved, save] = useState(false);
  const [loading, load] = useState(false);
  const [error, setError] = useState(false);
  const [ticket, choose] = useState(types[0]);
  const [open, show] = useState(false);
  const [message, announce] = useState("");
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <div className="grid min-w-0 gap-5">
        <Panel title="Buttons" icon={CursorClickIcon}>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              loading={loading}
              onClick={() => {
                load(true);
                announce("");
                setTimeout(() => {
                  load(false);
                  announce("Ticket reserved in this preview.");
                }, 1200);
              }}
            >
              {!loading && <TicketIcon weight="bold" aria-hidden />}
              {loading ? "Reserving…" : "Get tickets"}
            </Button>
            <Button
              variant="secondary"
              aria-pressed={saved}
              onClick={() => save(!saved)}
            >
              <HeartIcon
                aria-hidden
                weight={saved ? "fill" : "bold"}
                className={saved ? "text-foreground" : ""}
              />
              {saved ? "Saved" : "Save"}
            </Button>
            <Button variant="ghost" onClick={() => show(true)}>
              Preview <ArrowRightIcon aria-hidden weight="bold" />
            </Button>
          </div>
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            {message || "Try the loading, saved and dialog states."}
          </p>
        </Panel>
        <Panel title="Status badges" icon={SealCheckIcon}>
          <div className="flex flex-wrap gap-3">
            <Status tone="success">Checked in</Status>
            <Status tone="pending">Pending</Status>
            <Status tone="error">Invalid ticket</Status>
            <Status tone="offline">Offline</Status>
          </div>
        </Panel>
        <Panel title="Selection controls" icon={SlidersHorizontalIcon}>
          <Label className="min-h-12 justify-between text-base">
            Show available tickets only
            <Switch defaultChecked />
          </Label>
          <Label className="min-h-12 justify-between border-t text-base">
            Include free events
            <Checkbox defaultChecked />
          </Label>
        </Panel>
      </div>
      <Panel title="Form fields" icon={TextboxIcon}>
        <form
          className="grid gap-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const field = e.currentTarget.elements.namedItem(
              "email",
            ) as HTMLInputElement;
            setError(!field.validity.valid);
            if (!field.validity.valid) field.focus();
            else show(true);
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              placeholder="you@example.com"
              required
              type="email"
              aria-invalid={error}
              aria-describedby="hint"
              onChange={() => setError(false)}
            />
            <p
              id="hint"
              aria-live="polite"
              className={
                error
                  ? "text-sm text-destructive"
                  : "text-sm text-muted-foreground"
              }
            >
              {error
                ? "Enter a valid email, like ada@example.com."
                : "Preview only. No email will be sent."}
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="type">Ticket type</Label>
            <Select value={ticket} onValueChange={(v) => v && choose(v)}>
              <SelectTrigger id="type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem value={t} key={t} className="min-h-11">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="submit">
            Review ticket <ArrowRightIcon weight="bold" aria-hidden />
          </Button>
        </form>
      </Panel>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ticket preview</DialogTitle>
            <DialogDescription>{ticket} · Lagos Print Club</DialogDescription>
          </DialogHeader>
          <p>This is a sample ticket. No booking or payment will be made.</p>
          <DialogFooter>
            <DialogClose render={<Button />}>
              <CheckIcon weight="bold" aria-hidden />
              Done
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
