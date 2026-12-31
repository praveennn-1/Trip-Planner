import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const buttonVariants = cva("inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border font-sans text-xs font-medium uppercase tracking-[0.16em] transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50", {
    variants: {
        variant: {
            default: "border-border bg-accent text-accent-foreground hover:bg-accent-hover",
            primary: "border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover",
            saffron: "border-primary bg-primary text-primary-foreground hover:border-primary-hover hover:bg-primary-hover",
            outline: "border-border bg-surface text-foreground hover:bg-surface-muted",
            ghost: "border-transparent bg-transparent text-foreground hover:border-rule hover:bg-surface-muted",
            destructive: "border-destructive bg-destructive text-destructive-foreground hover:border-destructive-hover hover:bg-destructive-hover",
        },
        size: {
            default: "h-11 px-5 py-2",
            sm: "h-9 px-3.5 text-xs",
            lg: "h-12 px-6 text-sm",
        },
    },
    defaultVariants: {
        variant: "default",
        size: "default",
    },
});
export const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (<Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}/>);
});
Button.displayName = "Button";
