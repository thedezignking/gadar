import { cn } from "@/lib/utils";

/** Sunroom ticket-on-arch illustration for first-run empty states. */
export function EventIllustration() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 110"
      width="200"
      height="110"
      className="empty-state-art"
    >
      <path d="M25 92Q100 -50 175 92Z" fill="var(--apricot)" />
      <g transform="rotate(-10 100 60)">
        <rect x="38" y="24" width="124" height="70" rx="12" fill="var(--plum)" />
        <path d="M130 27V91" stroke="var(--apricot)" strokeDasharray="3 5" />
        <circle cx="74" cy="59" r="14" fill="var(--primary)" />
        <path
          d="M98 48H116M98 59H116M98 70H111"
          stroke="var(--apricot)"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}

/**
 * Shared empty state. Pass the illustration for a first-run screen, or a
 * Phosphor duotone icon (48–64 px) for filtered or secondary states. Use
 * `inset` inside an existing panel so it does not draw a second card.
 */
export function EmptyState({
  art,
  title,
  children,
  action,
  inset = false,
  level = 2,
  className,
}: {
  art?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  inset?: boolean;
  level?: 2 | 3;
  className?: string;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div
      className={cn("empty-state", inset && "empty-state-inset", className)}
    >
      {art && <div className="empty-state-media">{art}</div>}
      <Heading className="empty-state-title">{title}</Heading>
      {children && <div className="empty-state-body">{children}</div>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
