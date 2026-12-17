import {
  CheckCircleIcon,
  ClockIcon,
  WarningCircleIcon,
  WifiSlashIcon,
} from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

const tones = {
  success: [CheckCircleIcon, "bg-success/10 text-success"],
  pending: [ClockIcon, "bg-apricot/25 text-caution"],
  error: [WarningCircleIcon, "bg-destructive/10 text-destructive"],
  offline: [WifiSlashIcon, "bg-muted text-muted-foreground"],
} as const;

export function Status({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children?: React.ReactNode;
}) {
  const [Icon, style] = tones[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold",
        style,
      )}
    >
      <Icon size={16} aria-hidden />
      {children}
    </span>
  );
}
