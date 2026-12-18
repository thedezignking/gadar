import {
  CalendarCheckIcon,
  CheckCircleIcon,
  ClockIcon,
  NotePencilIcon,
  PencilSimpleLineIcon,
  ProhibitIcon,
  WarningCircleIcon,
  WifiSlashIcon,
} from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

/**
 * Status colours carry meaning, not decoration:
 * success is green, pending/needs-attention is amber, error is red and only
 * for something that failed or is invalid. Final or inactive lifecycle states
 * (draft, cancelled, ended) are neutral and told apart by icon and label.
 */
const tones = {
  success: [CheckCircleIcon, "bg-success/10 text-success"],
  pending: [ClockIcon, "bg-apricot/25 text-caution"],
  error: [WarningCircleIcon, "bg-destructive/10 text-destructive"],
  offline: [WifiSlashIcon, "bg-muted text-muted-foreground"],
  neutral: [null, "bg-muted text-muted-foreground"],
} as const;

type Tone = keyof typeof tones;
type IconType = typeof CheckCircleIcon;

export function Status({
  tone,
  icon,
  size = "md",
  children,
}: {
  tone: Tone;
  icon?: IconType;
  size?: "sm" | "md";
  children?: React.ReactNode;
}) {
  const [toneIcon, style] = tones[tone];
  const Icon = icon ?? toneIcon;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-semibold whitespace-nowrap",
        size === "sm"
          ? "gap-1 px-2.5 py-1 text-xs"
          : "gap-1.5 px-3 py-1 text-sm",
        style,
      )}
    >
      {Icon && (
        <Icon size={size === "sm" ? 14 : 16} weight="bold" aria-hidden />
      )}
      {children}
    </span>
  );
}

const lifecycle: Record<string, [Tone, IconType, string]> = {
  published: ["success", CheckCircleIcon, "Published"],
  postponed: ["pending", ClockIcon, "Postponed"],
  draft: ["neutral", PencilSimpleLineIcon, "Draft"],
  cancelled: ["neutral", ProhibitIcon, "Cancelled"],
  ended: ["neutral", CalendarCheckIcon, "Ended"],
};

/** One badge for an event's lifecycle state, used in lists and management. */
export function EventStatus({
  status,
  children,
}: {
  status: string;
  children?: React.ReactNode;
}) {
  const [tone, icon, label] = lifecycle[status] ?? [
    "neutral",
    NotePencilIcon,
    status.charAt(0).toUpperCase() + status.slice(1),
  ];
  return (
    <Status tone={tone} icon={icon} size="sm">
      {children ?? label}
    </Status>
  );
}

/** Published events with saved changes that guests cannot see yet. */
export function UnappliedEdits() {
  return (
    <Status tone="pending" icon={NotePencilIcon} size="sm">
      Unapplied edits
    </Status>
  );
}
