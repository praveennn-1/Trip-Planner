import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border border-[#ADC7E9]/25 bg-[#ADC7E9]/15 text-[#ADC7E9]",
        tier1: "border border-emerald-400/35 bg-emerald-950/60 text-emerald-200",
        tier2: "border border-[#ADC7E9]/35 bg-[#ADC7E9]/20 text-[#D8E6F7]",
        tier3: "border border-[#F4C542]/40 bg-[#F4C542]/15 text-[#F4C542]",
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
