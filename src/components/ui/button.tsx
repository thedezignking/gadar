"use client";

import { Button as Primitive } from "@base-ui/react/button";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-[9px] text-sm font-semibold leading-5 transition-colors disabled:opacity-50 [&_svg]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:enabled:bg-pressed",
        secondary: "bg-secondary hover:enabled:bg-border",
        outline: "bg-card border border-input hover:enabled:bg-muted",
        ghost: "hover:enabled:bg-muted",
        destructive: "bg-destructive text-white hover:enabled:brightness-90",
        link: "text-primary underline underline-offset-4 hover:enabled:text-pressed",
      },
      size: {
        default: "min-h-11 px-4 py-2.5 md:min-h-10 md:py-2",
        icon: "size-11 rounded-full",
        compact: "min-h-11 md:min-h-9 px-3 text-sm",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type Props = Omit<Primitive.Props, "className" | "children"> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
    className?: string;
    children?: React.ReactNode;
  };

export function Button({
  className,
  variant,
  size,
  loading,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <Primitive
      data-slot="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
    >
      {loading && (
        <CircleNotchIcon aria-hidden weight="bold" className="animate-spin" />
      )}
      {children}
    </Primitive>
  );
}
