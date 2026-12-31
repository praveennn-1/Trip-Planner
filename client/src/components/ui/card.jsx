import * as React from "react";
import { cn } from "@/lib/utils";
export function Card({ className, ...props }) {
    return (<div className={cn("rounded-[20px] border border-rule bg-surface text-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out)]", className)} {...props}/>);
}
export function CardHeader({ className, ...props }) {
    return <div className={cn("p-5 pb-3", className)} {...props}/>;
}
export function CardContent({ className, ...props }) {
    return <div className={cn("p-5 pt-0", className)} {...props}/>;
}
