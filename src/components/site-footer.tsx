"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

/** Gadar mark: an arched doorway with the sun rising through its threshold. */
function DoorMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
      <path
        fillRule="evenodd"
        d="M7 37V19a13 13 0 0 1 26 0v18Zm5 0a8 8 0 0 1 16 0Z"
      />
    </svg>
  );
}

/* Decorative stub barcode, derived from the tagline so it never changes. */
const bars = (() => {
  const out: { at: number; size: number }[] = [];
  let at = 0;
  for (const char of "GADAR*GOOD-THINGS-HAPPEN-TOGETHER*LAGOS-ABUJA-PH") {
    const code = char.charCodeAt(0);
    const size = (code % 4) + 1;
    out.push({ at, size });
    at += size + ((code >> 2) % 3) + 1;
  }
  return { out, length: at };
})();

function Barcode({ vertical }: { vertical?: boolean }) {
  const box = vertical ? `0 0 10 ${bars.length}` : `0 0 ${bars.length} 10`;
  return (
    <svg
      className={vertical ? "barcode barcode-v" : "barcode barcode-h"}
      viewBox={box}
      preserveAspectRatio="none"
      aria-hidden="true"
      fill="currentColor"
    >
      {bars.out.map(({ at, size }) =>
        vertical ? (
          <rect key={at} x="0" y={at} width="10" height={size} />
        ) : (
          <rect key={at} x={at} y="0" width={size} height="10" />
        ),
      )}
    </svg>
  );
}

type Item = { label: string; href?: string; onClick?: () => void };

function Section({ title, items }: { title: string; items: Item[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="fsec" data-open={open || undefined}>
      <h2 className="fsec-title">{title}</h2>
      <button
        type="button"
        className="fsec-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {title}
        <CaretDownIcon size={18} weight="bold" aria-hidden="true" />
      </button>
      <ul id={id} className="fsec-list">
        {items.map((item) => (
          <li key={item.label}>
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <button type="button" onClick={item.onClick}>
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Partiful-style footer card cut into an Eventporte-style ticket: a dashed
 * tear line with V notches where it meets the edges, and a barcode stub.
 * The stub sits right on wide screens and below on narrow ones.
 */
export default function SiteFooter({
  signedIn,
  createEvent,
}: {
  signedIn: boolean;
  createEvent: () => void;
}) {
  const sections: [string, Item[]][] = [
    [
      "Explore",
      [
        { label: "All events", href: "/#explore" },
        { label: "This weekend", href: "/?date=This+weekend#explore" },
        { label: "Free events", href: "/?price=Free#explore" },
      ],
    ],
    [
      "Cities",
      [
        { label: "Lagos", href: "/?city=Lagos#explore" },
        { label: "Abuja", href: "/?city=Abuja#explore" },
        { label: "Port Harcourt", href: "/?city=Port+Harcourt#explore" },
      ],
    ],
    [
      "Tickets",
      [
        signedIn
          ? { label: "My tickets", href: "/dashboard/tickets" }
          : { label: "Find my tickets", href: "/tickets" },
      ],
    ],
    [
      "Organize",
      [
        { label: "Create an event", onClick: createEvent },
        signedIn
          ? { label: "My events", href: "/dashboard/events" }
          : { label: "Organizer log in", href: "/login" },
        { label: "Door check-in", href: "/check-in" },
      ],
    ],
  ];
  return (
    <footer className="site-footer">
      <div className="ticket">
        <div className="ticket-main">
          <div className="ticket-top">
            <nav className="ticket-links" aria-label="Footer">
              {sections.map(([title, items]) => (
                <Section key={title} title={title} items={items} />
              ))}
            </nav>
            <p className="ticket-note">
              Good things happen together.
              <small>© {new Date().getFullYear()} Gadar · Lagos, WAT</small>
            </p>
          </div>
          <Link className="ticket-wordmark" href="/" aria-label="Gadar home">
            <DoorMark />
            <span aria-hidden="true">Gadar</span>
          </Link>
        </div>
        <div className="ticket-stub">
          <Barcode vertical />
          <Barcode />
        </div>
      </div>
    </footer>
  );
}
