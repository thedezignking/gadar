"use client";
import { useState } from "react";
import { CopyIcon, CheckIcon } from "@phosphor-icons/react";

const palette = [
  ["Canvas", "background"],
  ["Surface", "card"],
  ["Ink", "foreground"],
  ["Secondary text", "muted-foreground"],
  ["Action", "primary"],
  ["Pressed", "pressed"],
  ["Apricot", "apricot"],
  ["Plum", "plum"],
  ["Success", "success"],
  ["Caution", "caution"],
  ["Error", "destructive"],
  ["Control edge", "input"],
  ["Divider", "border"],
  ["Muted", "muted"],
];
export function Colours() {
  const [message, setMessage] = useState("");
  return (
    <section>
      <div className="mb-5 flex flex-wrap justify-between gap-2">
        <h2 className="text-section">Colour palette</h2>
        <span role="status" className="text-sm text-muted-foreground">
          {message || "Select a colour to copy its hex value"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-7">
        {palette.map(([name, token]) => (
          <button
            key={token}
            className="group text-left"
            onClick={async () => {
              const hex = getComputedStyle(document.documentElement)
                .getPropertyValue("--" + token)
                .trim();
              try {
                await navigator.clipboard.writeText(hex);
                setMessage(name + " copied · " + hex);
              } catch {
                setMessage(name + " · " + hex);
              }
            }}
          >
            <span
              style={{ backgroundColor: "var(--" + token + ")" }}
              className="block h-24 rounded-control border border-black/10"
            />
            <span className="mt-3 flex items-center justify-between gap-1 font-semibold">
              {name}
              {message.startsWith(name + " copied") ? (
                <CheckIcon aria-hidden />
              ) : (
                <CopyIcon
                  aria-hidden
                  className="shrink-0 text-muted-foreground"
                />
              )}
            </span>
            <span className="text-sm text-muted-foreground">--{token}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const specimens = [
  [
    "Display",
    "text-display font-bold tracking-tight",
    "Good things happen together.",
  ],
  [
    "Page title",
    "text-page font-bold tracking-tight",
    "Discover events in Lagos",
  ],
  ["Section title", "text-section font-bold", "This weekend"],
  ["Card title", "text-lg leading-6 font-bold", "Lagos Print Club"],
  ["Body", "text-base", "Join us for an afternoon of screen printing in Yaba."],
  ["Button", "text-base leading-5 font-semibold", "Get tickets · ₦5,000"],
  ["Supporting", "text-sm", "Sat, 20 Feb · 3:00 PM WAT"],
];
export function Typography() {
  return (
    <section>
      <h2 className="text-section">Avenir Next</h2>
      <p className="mt-1 text-muted-foreground">
        System sans-serif on devices without Avenir Next.
      </p>
      <div className="mt-6 divide-y rounded-panel border bg-card px-6">
        {specimens.map(([name, classes, example]) => (
          <div
            key={name}
            className="grid items-baseline gap-2 py-5 sm:grid-cols-[160px_1fr]"
          >
            <span className="text-sm text-muted-foreground">{name}</span>
            <span className={classes}>{example}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
