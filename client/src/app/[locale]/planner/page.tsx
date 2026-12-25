"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Route } from "lucide-react";
import { apiFetch, type StateUtItem } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import {
  SplitItineraryWorkspace,
  type TripView,
} from "@/components/trips/SplitItineraryWorkspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const PlannerFormSchema = z.object({
  stateCode: z.string().min(2),
  originCity: z.string().min(2),
  days: z.coerce.number().min(0.5).max(30),
  adults: z.coerce.number().int().min(1).max(20),
  travelStyle: z.enum(["budget", "mid", "premium"]),
  season: z.enum(["peak", "shoulder", "off", "festival_surge", "monsoon"]),
  intercityMode: z.enum([
    "train_sleeper",
    "train_3ac",
    "train_2ac",
    "bus_state",
    "bus_private",
    "flight_indicative",
    "cab",
    "self_drive",
  ]),
  theme: z.enum([
    "heritage",
    "pilgrimage",
    "road_trip",
    "train_journey",
    "wildlife",
    "honeymoon",
    "budget",
    "family",
    "senior",
    "solo",
    "nature",
  ]),
  wheelchairAccessible: z.boolean().default(false),
});

type PlannerFormValues = z.infer<typeof PlannerFormSchema>;

export default function PlannerPage() {
  const { accessToken, homeCity } = useAppStore();
  const [generatedTrip, setGeneratedTrip] = useState<TripView | null>(null);
  const [draftToken, setDraftToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { data: statesData } = useQuery({
    queryKey: ["all-states-planner"],
    queryFn: () => apiFetch<{ items: StateUtItem[] }>("/geo/states"),
  });

  const { register, handleSubmit } = useForm<PlannerFormValues>({
    resolver: zodResolver(PlannerFormSchema),
    defaultValues: {
      stateCode: "TN",
      originCity: homeCity || "Bengaluru",
      days: 3,
      adults: 2,
      travelStyle: "mid",
      season: "shoulder",
      intercityMode: "train_3ac",
      theme: "heritage",
      wheelchairAccessible: false,
    },
  });

  const onSubmit = async (values: PlannerFormValues) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ trip: TripView; draftToken?: string }>("/trips/generate", {
        method: "POST",
        token: accessToken,
        body: JSON.stringify(values),
      });
      setGeneratedTrip(res.trip);
      setDraftToken(res.draftToken ?? null);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const selectClass =
    "mt-1 h-10 w-full cursor-pointer rounded-none border-2 border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="border-b-2 border-rule pb-5">
        <h1 className="text-3xl font-bold tracking-tight">Plan Your India Trip</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Build a day-by-day route using verified destinations across India. Travel times follow
          real road routing, and costs use transparent INR breakdowns instead of guessed figures.
        </p>
      </div>

      <Card>
        <CardContent className="p-5">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-4">
            <div>
              <label htmlFor="planner-state" className="text-xs font-bold">
                Destination State or UT
              </label>
              <select id="planner-state" {...register("stateCode")} className={selectClass}>
                {(statesData?.items ?? [{ code: "TN", name: { en: "Tamil Nadu" } }]).map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name.en} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="planner-origin" className="text-xs font-bold">
                Origin City (India)
              </label>
              <Input id="planner-origin" {...register("originCity")} className="mt-1" />
            </div>

            <div>
              <label htmlFor="planner-days" className="text-xs font-bold">
                Duration (0.5 to 30 days)
              </label>
              <Input
                id="planner-days"
                type="number"
                step="0.5"
                {...register("days")}
                className="mt-1"
              />
            </div>

            <div>
              <label htmlFor="planner-adults" className="text-xs font-bold">
                Adults
              </label>
              <Input id="planner-adults" type="number" {...register("adults")} className="mt-1" />
            </div>

            <div>
              <label htmlFor="planner-style" className="text-xs font-bold">
                Travel Style
              </label>
              <select id="planner-style" {...register("travelStyle")} className={selectClass}>
                <option value="budget">Budget</option>
                <option value="mid">Mid-Range</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div>
              <label htmlFor="planner-season" className="text-xs font-bold">
                Season
              </label>
              <select id="planner-season" {...register("season")} className={selectClass}>
                <option value="shoulder">Shoulder</option>
                <option value="peak">Peak</option>
                <option value="festival_surge">Festival Surge</option>
                <option value="off">Off-Season</option>
                <option value="monsoon">Monsoon</option>
              </select>
            </div>

            <div>
              <label htmlFor="planner-mode" className="text-xs font-bold">
                Intercity Mode
              </label>
              <select id="planner-mode" {...register("intercityMode")} className={selectClass}>
                <option value="train_3ac">Train (3AC)</option>
                <option value="train_sleeper">Train (Sleeper)</option>
                <option value="train_2ac">Train (2AC)</option>
                <option value="bus_state">State RTC Bus</option>
                <option value="bus_private">Private AC Bus</option>
                <option value="cab">Shared Cab</option>
                <option value="self_drive">Self-Drive</option>
                <option value="flight_indicative">Flight (Indicative)</option>
              </select>
            </div>

            <div>
              <label htmlFor="planner-theme" className="text-xs font-bold">
                Theme
              </label>
              <select id="planner-theme" {...register("theme")} className={selectClass}>
                <option value="heritage">Heritage</option>
                <option value="pilgrimage">Pilgrimage</option>
                <option value="wildlife">Wildlife</option>
                <option value="road_trip">Road Trip</option>
                <option value="train_journey">Train Journey</option>
                <option value="family">Family</option>
                <option value="budget">Budget</option>
                <option value="honeymoon">Honeymoon</option>
                <option value="senior">Senior</option>
                <option value="solo">Solo</option>
                <option value="nature">Nature</option>
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <input
                type="checkbox"
                id="wheelchair"
                {...register("wheelchairAccessible")}
                className="h-4 w-4 cursor-pointer accent-primary"
              />
              <label htmlFor="wheelchair" className="cursor-pointer text-xs font-medium">
                Prioritize wheelchair-accessible places
              </label>
            </div>

            <div className="md:col-span-2 md:flex md:justify-end">
              <Button type="submit" variant="saffron" size="lg" disabled={loading}>
                <Route className="h-4 w-4" aria-hidden="true" />
                <span>{loading ? "Generating Grounded Trip..." : "Generate Grounded Itinerary"}</span>
              </Button>
            </div>
          </form>
          {errorMsg && (
            <p role="alert" className="mt-3 text-xs font-bold text-destructive-text">
              {errorMsg}
            </p>
          )}
        </CardContent>
      </Card>

      {generatedTrip && (
        <SplitItineraryWorkspace initialTrip={generatedTrip} draftToken={draftToken} />
      )}
    </main>
  );
}
