import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-none border px-2.5 py-0.5 font-sans text-xs font-medium transition-colors duration-150",
  {
    variants: {
      variant: {
        default: "border-info-border bg-info-surface text-info-foreground",
        tier1: "border-success-border bg-success-surface text-success-foreground",
        tier2: "border-info-border bg-info-surface text-info-foreground",
        tier3: "border-warning-border bg-warning-surface text-warning-foreground",
        outline: "border-border bg-surface text-foreground",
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
