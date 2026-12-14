"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Calendar,
  Clock,
  ExternalLink,
  Flag,
  IndianRupee,
  MapPin,
  Scale,
  ShieldAlert,
  Train,
  Utensils,
} from "lucide-react";
import { apiFetch, type PlaceItem } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function PlaceKeyNotesCard({ place }: { place: PlaceItem }) {
  const t = useTranslations("tiers");
  const { compareSlugs, toggleCompareSlug, accessToken } = useAppStore();
  const isCompared = compareSlugs.includes(place.slug);

  const [reportOpen, setReportOpen] = useState(false);
  const [field, setField] = useState("entryFees");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [note, setNote] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  const tierVariant =
    place.verificationTier === "tier1_hero"
      ? "tier1"
      : place.verificationTier === "tier2_standard"
        ? "tier2"
        : "tier3";

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/places/${place._id}/report-error`, {
        method: "POST",
        token: accessToken,
        body: JSON.stringify({
          field,
          suggestedValue,
          note,
        }),
      });
      setReportStatus("Submitted to admin review queue. Thank you!");
      setSuggestedValue("");
      setNote("");
    } catch (err) {
      setReportStatus((err as Error).message);
    }
  };

  const kn = place.keyNotes;
  const [lng, lat] = place.location.coordinates;

  return (
    <Card className="overflow-hidden">
      {place.photos[0] && (
        <div className="relative h-56 w-full bg-surface-muted">
          <img
            src={place.photos[0].url}
            alt={place.photos[0].caption || place.name.en}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] text-white">
            {place.photos[0].attribution} ({place.photos[0].license})
          </span>
        </div>
      )}

      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={tierVariant}>{t(place.verificationTier)}</Badge>
            <Badge variant="outline">{place.type.replace(/_/g, " ")}</Badge>
            <Badge variant="outline">
              {place.stateCode} · {place.districtSlug}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
            {place.name.en}
          </h1>
          {(place.name.ta || place.name.hi || place.name.local) && (
            <p className="mt-1 text-sm text-text-secondary">
              {[place.name.ta, place.name.hi, place.name.local].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={isCompared ? "saffron" : "outline"}
            onClick={() => toggleCompareSlug(place.slug)}
          >
            <Scale className="h-3.5 w-3.5" />
            {isCompared ? "In Compare" : "Compare"}
          </Button>

          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="sm" variant="outline">
                <Flag className="h-3.5 w-3.5" />
                Report an error
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle className="text-lg font-bold">
                Report an Error — {place.name.en}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-text-secondary">
                Submissions enter the editor/admin verification queue. Never guess fees or hours.
              </DialogDescription>
              <form onSubmit={submitReport} className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold">Field</label>
                  <select
                    value={field}
                    onChange={(e) => setField(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm"
                  >
                    <option value="entryFees">Entry / Camera Fees</option>
                    <option value="openingHours">Opening Hours / Closed Days</option>
                    <option value="permits">Permits (ILP / PAP)</option>
                    <option value="coordinates">Coordinates / District</option>
                    <option value="description">Description / History</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Verified Correction</label>
                  <Input
                    required
                    value={suggestedValue}
                    onChange={(e) => setSuggestedValue(e.target.value)}
                    placeholder="e.g. ₹50 Indian adult, closed Fridays"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Source / Note</label>
                  <Input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Official board URL or visit date"
                  />
                </div>
                {reportStatus && (
                  <p className="text-xs font-medium text-brand-teal">{reportStatus}</p>
                )}
                <Button type="submit" variant="saffron" className="w-full">
                  Submit to Review Queue
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <p className="text-sm leading-relaxed text-text-primary">
          {kn.description.value || "Description pending editorial verification."}
        </p>

        {kn.historySignificance.value && (
          <div className="rounded-xl bg-surface-muted p-4 text-sm">
            <p className="font-semibold">History & Significance</p>
            <p className="mt-1 text-text-secondary">{kn.historySignificance.value}</p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Clock className="h-4 w-4 text-brand-saffron" />
              Opening Hours & Closed Days
            </div>
            <p className="mt-1.5 text-text-secondary">
              {kn.openingHours.isUnverified || !kn.openingHours.value
                ? t("unverified")
                : kn.openingHours.value}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Closed:{" "}
              {kn.closedDays.isUnverified || kn.closedDays.value.length === 0
                ? t("unverified")
                : kn.closedDays.value.join(", ")}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <IndianRupee className="h-4 w-4 text-brand-teal" />
              Entry & Camera Fees
            </div>
            {kn.entryFees.isUnverified || kn.entryFees.indianAdultInr === null ? (
              <p className="mt-1.5 font-medium text-amber-700 dark:text-amber-300">
                {t("unverified")} (confirm locally)
              </p>
            ) : (
              <div className="mt-1.5 space-y-0.5 tabular-nums text-text-secondary">
                <p>Indian Adult: ₹{kn.entryFees.indianAdultInr}</p>
                {kn.entryFees.indianChildInr !== null && (
                  <p>Child: ₹{kn.entryFees.indianChildInr}</p>
                )}
                {kn.entryFees.cameraFeeInr !== null && (
                  <p>Camera: ₹{kn.entryFees.cameraFeeInr}</p>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Calendar className="h-4 w-4 text-brand-indigo dark:text-sky-400" />
              Best Season & Duration
            </div>
            <p className="mt-1.5 text-text-secondary">
              {kn.bestSeason.label ||
                (kn.bestSeason.months.length > 0
                  ? `Months: ${kn.bestSeason.months.join(", ")}`
                  : t("unverified"))}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Duration:{" "}
              {kn.recommendedDurationMinutes.value
                ? `${kn.recommendedDurationMinutes.value} mins`
                : t("unverified")}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Permits, Safari & Altitude
            </div>
            <p className="mt-1.5 text-text-secondary">
              Permit:{" "}
              {kn.permits.required
                ? `${kn.permits.permitType} required`
                : kn.permits.permitType === "unverified"
                  ? t("unverified")
                  : "None"}
            </p>
            {kn.altitudeMeters && (
              <p className="mt-1 text-xs text-text-secondary">
                Altitude: {kn.altitudeMeters}m {kn.acclimatizationNotes ? `· ${kn.acclimatizationNotes}` : ""}
              </p>
            )}
            {kn.safariSeasonsAndMonsoonClosures.closureNote && (
              <p className="mt-1 text-xs text-text-secondary">
                {kn.safariSeasonsAndMonsoonClosures.closureNote}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Train className="h-4 w-4 text-brand-teal" />
              Nearest Hubs & Access
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              Rail:{" "}
              {kn.nearestHubs.railway.isUnverified || !kn.nearestHubs.railway.name
                ? t("unverified")
                : `${kn.nearestHubs.railway.name} (${kn.nearestHubs.railway.distanceKm} km)`}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Airport:{" "}
              {kn.nearestHubs.airport.isUnverified || !kn.nearestHubs.airport.name
                ? t("unverified")
                : `${kn.nearestHubs.airport.name} (${kn.nearestHubs.airport.distanceKm} km)`}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Wheelchair:{" "}
              {kn.accessibility.wheelchairAccessible === null
                ? t("unverified")
                : kn.accessibility.wheelchairAccessible
                  ? "Accessible"
                  : "Limited"}
            </p>
          </div>

          <div className="rounded-xl border border-border-subtle p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Utensils className="h-4 w-4 text-brand-saffron" />
              Etiquette, Food & Links
            </div>
            <p className="mt-1.5 text-xs text-text-secondary">
              {kn.dressCodeAndEtiquette.value || "Standard local etiquette applies."}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-teal hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" />
              Open in Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {kn.safetyAndAdvisories.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4" /> Official Safety Advisories
            </p>
            <ul className="mt-1 list-disc pl-5">
              {kn.safetyAndAdvisories.map((adv, i) => (
                <li key={i}>
                  {adv.text} ({adv.source}, {adv.date})
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-border-subtle pt-4 text-xs text-text-secondary">
          <p className="font-semibold text-text-primary">Sources & Provenance</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {place.sourceRecords.map((sr, idx) => (
              <span key={idx} className="rounded-full bg-surface-muted px-2.5 py-1">
                {sr.source} ({sr.license})
              </span>
            ))}
            {place.aiSummarizedFromSources && (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                AI-summarized strictly from verified sources
              </span>
            )}
            <span className="rounded-full bg-surface-muted px-2.5 py-1">
              Last verified:{" "}
              {place.lastVerified ? place.lastVerified.slice(0, 10) : t("unverified")}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
