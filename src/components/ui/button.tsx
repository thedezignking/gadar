"use client";

import { Button as Primitive } from "@base-ui/react/button";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Sunroom buttons. One shape (pill), three sizes, and colour by role:
 * default is the one orange action on a screen, secondary is a soft ink tint
 * with no border, ghost is for row and toolbar actions, destructive only
 * confirms a destructive step. Selected states use ink, never orange.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors disabled:opacity-50 [&_svg]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:enabled:bg-pressed",
        secondary:
          "bg-foreground/[0.06] text-foreground hover:enabled:bg-foreground/[0.1]",
        ghost: "text-foreground hover:enabled:bg-foreground/[0.06]",
        destructive: "bg-destructive text-white hover:enabled:brightness-90",
        link: "text-primary underline underline-offset-4 hover:enabled:text-pressed",
      },
      size: {
        default: "min-h-11 px-5 text-[15px] leading-5",
        sm: "min-h-11 px-4 text-sm leading-5 md:min-h-9",
        lg: "min-h-13 px-7 text-[17px] leading-6",
        icon: "size-11",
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
