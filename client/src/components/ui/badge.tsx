import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-surface-muted text-text-primary",
        tier1: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
        tier2: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
        tier3: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
        outline: "border border-border-subtle text-text-secondary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
