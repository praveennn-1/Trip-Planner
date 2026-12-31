"use client";
import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";
export const Tabs = TabsPrimitive.Root;
export function TabsList({ className, ...props }) {
    return (<TabsPrimitive.List className={cn("inline-flex flex-wrap items-center border border-rule bg-surface", className)} {...props}/>);
}
export function TabsTrigger({ className, ...props }) {
    return (<TabsPrimitive.Trigger className={cn("cursor-pointer border-r border-rule px-4 py-2 font-sans text-xs font-medium text-foreground transition-colors duration-150 last:border-r-0 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-primary data-[state=active]:text-primary-foreground", className)} {...props}/>);
}
export const TabsContent = TabsPrimitive.Content;
