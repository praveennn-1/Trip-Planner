import * as React from "react";
import { cn } from "@/lib/utils";
export const Input = React.forwardRef(({ className, ...props }, ref) => (<input ref={ref} className={cn("flex h-11 w-full rounded-full border border-[#c9b48d] bg-background px-4 py-2 font-sans text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50", className)} {...props}/>));
Input.displayName = "Input";
