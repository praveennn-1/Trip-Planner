"use client";

import { useState } from "react";
import type { CostBreakdownOutput } from "@bharatyatra/shared";
import { ExternalLink, IndianRupee, SlidersHorizontal } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function fmtInr(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export function CostBreakdownPanel({
  cost,
  optimizeContext,
}: {
  cost: CostBreakdownOutput;
  optimizeContext?: {
    cityTier: string;
    season: string;
    travelStyle: string;
    days: number;
    adults: number;
    intercityMode: string;
    intercityDistanceKm: number;
  };
}) {
  const [targetBudget, setTargetBudget] = useState("");
  const [optResult, setOptResult] = useState<{
    fitsBudget: boolean;
    changesApplied: string[];
    estimate: CostBreakdownOutput;
  } | null>(null);

  const activeCost = optResult?.estimate ?? cost;

  const runOptimize = async () => {
    if (!optimizeContext || !targetBudget) return;
    const res = await apiFetch<{
      fitsBudget: boolean;
      changesApplied: string[];
      estimate: CostBreakdownOutput;
    }>("/cost/optimize", {
      method: "POST",
      body: JSON.stringify({
        ...optimizeContext,
        targetBudgetInr: Number(targetBudget),
      }),
    });
    setOptResult(res);
  };

  const rows = [
    { label: "Stay", range: activeCost.stay },
    { label: "Food", range: activeCost.food },
    { label: "Intercity Transport", range: activeCost.intercityTransport },
    { label: "Local Transport", range: activeCost.localTransport },
    { label: "Entry Fees", range: activeCost.entryFees },
    { label: "Activities & Guides", range: activeCost.activitiesGuides },
    { label: "10% Contingency Buffer", range: activeCost.buffer10Pct },
  ];

  const bookingLinkClass =
    "inline-flex items-center gap-1 border-2 border-border bg-surface px-3 py-1 font-bold transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-muted-foreground">Transparent INR Cost Breakdown</p>
          <h3 className="mt-1 flex flex-wrap items-center gap-1 text-2xl font-bold tabular-nums">
            <IndianRupee className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <span>
              {fmtInr(activeCost.totalGroup.low)} to {fmtInr(activeCost.totalGroup.high)}
            </span>
          </h3>
          <p className="text-xs tabular-nums text-muted-foreground">
            Per person: {fmtInr(activeCost.perPerson.low)} to {fmtInr(activeCost.perPerson.high)} |
            Per day: {fmtInr(activeCost.perDayGroup.low)} to {fmtInr(activeCost.perDayGroup.high)}
          </p>
        </div>
        <Badge
          variant={
            activeCost.confidence === "high"
              ? "tier1"
              : activeCost.confidence === "medium"
                ? "tier2"
                : "tier3"
          }
        >
          Confidence: {activeCost.confidence.toUpperCase()}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2 text-sm">
          {rows.map((r) => (
            <div
              key={r.label}
              className="flex items-center justify-between gap-2 border-2 border-border bg-surface-muted px-3 py-2"
            >
              <span>{r.label}</span>
              <span className="font-bold tabular-nums">
                {fmtInr(r.range.low)} to {fmtInr(r.range.high)}
              </span>
            </div>
          ))}
        </div>

        {optimizeContext && (
          <div className="border-2 border-border bg-surface-muted p-3">
            <label htmlFor="target-budget-inr" className="text-xs font-bold">
              Fit My Budget Optimizer (INR)
            </label>
            <div className="mt-2 flex gap-2">
              <Input
                id="target-budget-inr"
                type="number"
                value={targetBudget}
                onChange={(e) => setTargetBudget(e.target.value)}
                placeholder="Target INR e.g. 15000"
                aria-label="Target budget in INR"
              />
              <Button type="button" size="sm" variant="saffron" onClick={runOptimize}>
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Optimize</span>
              </Button>
            </div>
            {optResult && (
              <div className="mt-2 text-xs text-muted-foreground">
                <p className="font-bold text-link">
                  {optResult.fitsBudget ? "Fits target budget!" : "Closest adjusted estimate:"}
                </p>
                <ul className="mt-1 list-disc pl-4">
                  {optResult.changesApplied.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="text-xs text-muted-foreground">
          <p className="font-bold text-foreground">Assumptions</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {activeCost.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-2 border-t-2 border-rule pt-3 text-xs">
          <a
            href={activeCost.bookingDeepLinks.trainsUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={bookingLinkClass}
          >
            <span>IRCTC Trains</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={activeCost.bookingDeepLinks.busesUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={bookingLinkClass}
          >
            <span>RedBus</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={activeCost.bookingDeepLinks.flightsUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={bookingLinkClass}
          >
            <span>Flights</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href={activeCost.bookingDeepLinks.staysUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={bookingLinkClass}
          >
            <span>Stays</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
