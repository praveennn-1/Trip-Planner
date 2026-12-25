"use client";

import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CostBreakdownOutput } from "@bharatyatra/shared";
import {
  ArrowDown,
  CalendarPlus,
  Download,
  GripVertical,
  MapPin,
  MessageSquare,
  Share2,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch, getApiBaseUrl } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { IndiaMapLibre, type MapPlacePin } from "@/components/map/IndiaMapLibre";
import { CostBreakdownPanel } from "@/components/trips/CostBreakdownPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface TripStopView {
  placeId: string;
  slug: string;
  name: string;
  type: string;
  coordinates: [number, number];
  verificationTier: string;
  recommendedDurationMinutes: number;
  transitFromPrev: {
    distanceKm: number;
    durationMinutes: number;
    source: string;
  } | null;
}

export interface TripDayView {
  dayNumber: number;
  theme: string;
  stops: TripStopView[];
}

export interface TripView {
  _id: string;
  title: string;
  stateCode: string;
  shareSlug?: string | null;
  input: Record<string, unknown>;
  days: TripDayView[];
  costEstimate: CostBreakdownOutput;
}

function SortableStopCard({ stop }: { stop: TripStopView }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: stop.placeId,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="space-y-1.5">
      {stop.transitFromPrev && (
        <p className="flex items-center gap-1 pl-4 text-[11px] tabular-nums text-muted-foreground">
          <ArrowDown className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>
            {stop.transitFromPrev.distanceKm} km, ~{stop.transitFromPrev.durationMinutes} min (
            {stop.transitFromPrev.source})
          </span>
        </p>
      )}
      <div className="flex items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            aria-label={`Reorder ${stop.name}`}
            className="cursor-grab p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <Link
              href={`/places/${stop.slug}`}
              className="text-sm font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {stop.name}
            </Link>
            <p className="text-xs tabular-nums text-muted-foreground">
              {stop.type.replace(/_/g, " ")}, ~{stop.recommendedDurationMinutes} min
            </p>
          </div>
        </div>
        <Badge variant="outline">{stop.type.replace(/_/g, " ")}</Badge>
      </div>
    </div>
  );
}

export function SplitItineraryWorkspace({
  initialTrip,
  draftToken,
}: {
  initialTrip: TripView;
  draftToken?: string | null;
}) {
  const { accessToken } = useAppStore();
  const [trip, setTrip] = useState<TripView>(initialTrip);
  const draftHeaders = draftToken ? { "x-draft-token": draftToken } : undefined;
  const [chatInput, setChatInput] = useState("");
  const [proposal, setProposal] = useState<{
    proposalId: string;
    summary: string;
    addedPlaceNames: string[];
    removedPlaceNames: string[];
    costDeltaLowInr: number;
    costDeltaHighInr: number;
  } | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = async (dayNumber: number, event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const nextDays = trip.days.map((d) => {
      if (d.dayNumber !== dayNumber) return d;
      const oldIdx = d.stops.findIndex((s) => s.placeId === active.id);
      const newIdx = d.stops.findIndex((s) => s.placeId === over.id);
      return { ...d, stops: arrayMove(d.stops, oldIdx, newIdx) };
    });

    setTrip({ ...trip, days: nextDays });

    const res = await apiFetch<{ trip: TripView }>(`/trips/${trip._id}/reorder`, {
      method: "PATCH",
      token: accessToken,
      headers: draftHeaders,
      body: JSON.stringify({
        days: nextDays.map((d) => ({
          dayNumber: d.dayNumber,
          theme: d.theme,
          placeIds: d.stops.map((s) => s.placeId),
        })),
      }),
    });
    setTrip(res.trip);
  };

  const submitChatEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const res = await apiFetch<{ proposal: NonNullable<typeof proposal> }>(
      `/trips/${trip._id}/chat-edit`,
      {
        method: "POST",
        token: accessToken,
        headers: draftHeaders,
        body: JSON.stringify({ instruction: chatInput }),
      },
    );
    setProposal(res.proposal);
  };

  const confirmProposal = async () => {
    if (!proposal) return;
    const res = await apiFetch<{ trip: TripView }>(
      `/trips/${trip._id}/chat-edit/${proposal.proposalId}/confirm`,
      { method: "POST", token: accessToken, headers: draftHeaders },
    );
    setTrip(res.trip);
    setProposal(null);
    setChatInput("");
  };

  const createShareLink = async () => {
    const res = await apiFetch<{ shareSlug: string }>(`/trips/${trip._id}/share`, {
      method: "POST",
      token: accessToken,
      headers: draftHeaders,
    });
    const url = `${window.location.origin}/share/${res.shareSlug}`;
    setShareUrl(url);
  };

  const downloadFile = async (ext: "pdf" | "ics") => {
    const headers: Record<string, string> = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    if (draftToken) headers["x-draft-token"] = draftToken;
    const res = await fetch(`${getApiBaseUrl()}/trips/${trip._id}/export/${ext}`, {
      credentials: "include",
      headers,
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `goindia-ai-${trip._id}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const mapPins: MapPlacePin[] = trip.days.flatMap((d) =>
    d.stops.map((s) => ({
      slug: s.slug,
      name: { en: s.name },
      type: s.type,
      stateCode: trip.stateCode,
      districtSlug: "",
      verificationTier: s.verificationTier,
      location: { coordinates: s.coordinates },
      dayNumber: d.dayNumber,
    })),
  );

  const googleMapsRouteUrl =
    mapPins.length > 0
      ? `https://www.google.com/maps/dir/${mapPins
          .map((p) => `${p.location.coordinates[1]},${p.location.coordinates[0]}`)
          .join("/")}`
      : "https://www.google.com/maps";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-border bg-surface p-4">
        <div>
          <h2 className="text-xl font-bold">{trip.title}</h2>
          <p className="text-xs text-muted-foreground">
            Drag stops to recalculate road travel times and INR cost estimates.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => downloadFile("pdf")}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>PDF</span>
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => downloadFile("ics")}>
            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.ICS</span>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={googleMapsRouteUrl} target="_blank" rel="noopener noreferrer">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Google Maps</span>
            </a>
          </Button>
          <Button type="button" size="sm" variant="saffron" onClick={createShareLink}>
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share</span>
          </Button>
        </div>
      </div>

      {shareUrl && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border-2 border-success-border bg-success-surface px-4 py-2.5 text-xs text-success-foreground"
        >
          <span>Share link ready: {shareUrl}</span>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Check out my GoIndia trip: ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Share on WhatsApp
          </a>
        </div>
      )}

      <Tabs defaultValue="split">
        <TabsList>
          <TabsTrigger value="split">Itinerary &amp; Map</TabsTrigger>
          <TabsTrigger value="cost">INR Cost Breakdown</TabsTrigger>
        </TabsList>

        <TabsContent value="split" className="mt-4 grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-6">
            {trip.days.map((day) => (
              <Card key={day.dayNumber}>
                <CardContent className="space-y-3 p-4">
                  <h3 className="font-bold">
                    Day {day.dayNumber}: {day.theme}
                  </h3>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => handleDragEnd(day.dayNumber, e)}
                  >
                    <SortableContext
                      items={day.stops.map((s) => s.placeId)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {day.stops.map((stop) => (
                          <SortableStopCard key={stop.placeId} stop={stop} />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </CardContent>
              </Card>
            ))}

            <Card>
              <CardContent className="space-y-3 p-4">
                <p className="flex items-center gap-1.5 text-sm font-bold">
                  <MessageSquare className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  <span>Customize Itinerary (Review Changes Before Saving)</span>
                </p>
                <form onSubmit={submitChatEdit} className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder='e.g. "Make day 2 cheaper"'
                    aria-label="AI chat edit instruction"
                  />
                  <Button type="submit" variant="default" size="sm">
                    Preview Diff
                  </Button>
                </form>

                {proposal && (
                  <div className="border-2 border-warning-border bg-warning-surface p-3 text-xs text-warning-foreground">
                    <p className="font-bold">Proposed Diff: {proposal.summary}</p>
                    <p className="mt-1">
                      Added: {proposal.addedPlaceNames.join(", ") || "None"} | Removed:{" "}
                      {proposal.removedPlaceNames.join(", ") || "None"}
                    </p>
                    <p className="mt-1 tabular-nums">
                      INR Delta: {proposal.costDeltaLowInr >= 0 ? "+" : ""}₹
                      {proposal.costDeltaLowInr} to {proposal.costDeltaHighInr >= 0 ? "+" : ""}₹
                      {proposal.costDeltaHighInr}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Button type="button" size="sm" variant="saffron" onClick={confirmProposal}>
                        Confirm &amp; Apply
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setProposal(null)}
                      >
                        Discard
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <IndiaMapLibre
              places={mapPins}
              center={mapPins[0]?.location.coordinates ?? [78.9629, 21.5937]}
              zoom={6.5}
              showRouteLine
              heightClass="h-[540px]"
            />
          </div>
        </TabsContent>

        <TabsContent value="cost" className="mt-4">
          <CostBreakdownPanel cost={trip.costEstimate} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
