import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const badgeVariants = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 font-sans text-[11px] font-medium uppercase tracking-[0.14em] transition-colors duration-150", {
    variants: {
        variant: {
            default: "border-rule bg-surface-muted text-foreground",
            tier1: "border-rule bg-surface-muted text-foreground",
            tier2: "border-rule bg-surface-muted text-foreground",
            tier3: "border-rule bg-surface-muted text-muted-foreground",
            outline: "border-rule bg-surface text-foreground",
        },
    },
    defaultVariants: {
        variant: "default",
    },
});
export function Badge({ className, variant, ...props }) {
    return <span className={cn(badgeVariants({ variant }), className)} {...props}/>;
}
