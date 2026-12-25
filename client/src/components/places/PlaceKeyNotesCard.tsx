"use client";

import { useState } from "react";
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
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem, type RelatedVisualItem } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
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

export function PlaceKeyNotesCard({
  place,
  relatedVisuals = [],
}: {
  place: PlaceItem;
  relatedVisuals?: RelatedVisualItem[];
}) {
  const { compareSlugs, toggleCompareSlug, accessToken } = useAppStore();
  const isCompared = compareSlugs.includes(place.slug);

  const [reportOpen, setReportOpen] = useState(false);
  const [field, setField] = useState("entryFees");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [note, setNote] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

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
      setReportStatus("Submitted to our editorial review queue. Thank you.");
      setSuggestedValue("");
      setNote("");
    } catch (err) {
      setReportStatus((err as Error).message);
    }
  };

  const kn = place.keyNotes;
  const [lng, lat] = place.location.coordinates;
  const alternateNames = place.name.local || "";

  const leadPhoto = place.photos[0];
  const chapterTwoPhoto = place.photos[1] || relatedVisuals[0]?.photo || leadPhoto;
  const chapterThreePhoto = relatedVisuals[1]?.photo || relatedVisuals[0]?.photo || leadPhoto;

  const seasonSummary =
    kn.bestSeason.label ||
    (kn.bestSeason.months.length > 0
      ? `Recommended months: ${kn.bestSeason.months.join(", ")}`
      : "Suitable year-round; check monsoon and peak holiday crowds locally.");

  const accessSummary = [
    kn.nearestHubs.railway.name && !kn.nearestHubs.railway.isUnverified
      ? `Nearest railhead: ${kn.nearestHubs.railway.name} (${kn.nearestHubs.railway.distanceKm} km)`
      : null,
    kn.nearestHubs.airport.name && !kn.nearestHubs.airport.isUnverified
      ? `Nearest airport: ${kn.nearestHubs.airport.name} (${kn.nearestHubs.airport.distanceKm} km)`
      : null,
    kn.openingHours.value && !kn.openingHours.isUnverified
      ? `Hours: ${kn.openingHours.value}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const logisticsSummary = [
    kn.entryFees.indianAdultInr !== null && !kn.entryFees.isUnverified
      ? `Entry starts at ₹${kn.entryFees.indianAdultInr} for Indian adults`
      : "Confirm entry ticket pricing at the gate counter",
    kn.permits.required
      ? `${kn.permits.permitType} permit required`
      : kn.permits.permitType === "unverified"
        ? "Check local permit requirements"
        : "No special entry permit required",
    kn.recommendedDurationMinutes.value
      ? `Allow around ${kn.recommendedDurationMinutes.value} minutes to explore`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card className="overflow-hidden">
      {leadPhoto && (
        <div className="relative h-64 w-full border-b-2 border-border bg-surface-muted md:h-80">
          <img
            src={leadPhoto.url}
            alt={leadPhoto.caption || formatPlaceName(place.name.en)}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-2 right-2 border-2 border-border bg-hero-bg px-3 py-1 text-xs font-medium text-hero-foreground">
            {leadPhoto.attribution} ({leadPhoto.license})
          </span>
        </div>
      )}

      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{formatPlaceType(place.type)}</Badge>
            <Badge variant="outline">
              {place.stateCode}, {formatSlugTitle(place.districtSlug)}
            </Badge>
          </div>
          <h1 className="mt-2.5 text-3xl font-bold tracking-tight md:text-4xl">
            {formatPlaceName(place.name.en)}
          </h1>
          {alternateNames && (
            <p className="mt-1 text-base text-muted-foreground">{alternateNames}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={isCompared ? "saffron" : "outline"}
            onClick={() => toggleCompareSlug(place.slug)}
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isCompared ? "In Compare" : "Compare"}</span>
          </Button>

          <Dialog open={reportOpen} onOpenChange={setReportOpen}>
            <DialogTrigger asChild>
              <Button type="button" size="sm" variant="outline">
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Report an error</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle className="text-lg font-bold">
                Report an Error: {place.name.en}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                Corrections go to our editorial review queue. We verify official fees and hours
                before publishing.
              </DialogDescription>
              <form onSubmit={submitReport} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="report-field" className="text-xs font-bold">
                    Field
                  </label>
                  <select
                    id="report-field"
                    value={field}
                    onChange={(e) => setField(e.target.value)}
                    className="mt-1 h-10 w-full cursor-pointer rounded-none border-2 border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="entryFees">Entry / Camera Fees</option>
                    <option value="openingHours">Opening Hours / Closed Days</option>
                    <option value="permits">Permits (ILP / PAP)</option>
                    <option value="coordinates">Coordinates / District</option>
                    <option value="description">Description / History</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="report-correction" className="text-xs font-bold">
                    Verified Correction
                  </label>
                  <Input
                    id="report-correction"
                    required
                    value={suggestedValue}
                    onChange={(e) => setSuggestedValue(e.target.value)}
                    placeholder="e.g. ₹50 Indian adult, closed Fridays"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label htmlFor="report-note" className="text-xs font-bold">
                    Source / Note
                  </label>
                  <Input
                    id="report-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Official board URL or visit date"
                    className="mt-1"
                  />
                </div>
                {reportStatus && (
                  <p role="status" className="text-xs font-bold text-link">
                    {reportStatus}
                  </p>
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
        <p className="font-serif text-base leading-relaxed text-foreground md:text-lg">
          {kn.description.value ||
            `${formatPlaceName(place.name.en)} is a noted ${formatPlaceType(place.type).toLowerCase()} destination in ${formatSlugTitle(place.districtSlug)}, ${place.stateCode}.`}
        </p>

        {leadPhoto && (
          <section aria-label="Visual guide" className="space-y-3 border-t-4 border-border pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-sans text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                  Visual Guide
                </p>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                  {formatPlaceName(place.name.en)} in Pictures
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Setting, arrival guidance, and nearby landscape
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <article className="flex flex-col border-2 border-border bg-surface-muted">
                <div className="aspect-[16/10] w-full overflow-hidden border-b-2 border-border">
                  <img
                    src={leadPhoto.url}
                    alt={leadPhoto.caption || formatPlaceName(place.name.en)}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-link">
                      01 · Setting &amp; Overview
                    </p>
                    <h3 className="mt-1 font-sans text-base font-extrabold text-foreground">
                      What makes it worth visiting
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {kn.historySignificance.value ||
                        kn.description.value ||
                        `${formatPlaceType(place.type)} landmark situated in ${formatSlugTitle(place.districtSlug)}, ${place.stateCode}.`}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-rule pt-2 text-xs text-muted-foreground">
                    Photo: {leadPhoto.attribution}
                  </p>
                </div>
              </article>

              {chapterTwoPhoto && (
                <article className="flex flex-col border-2 border-border bg-surface-muted">
                  <div className="aspect-[16/10] w-full overflow-hidden border-b-2 border-border">
                    <img
                      src={chapterTwoPhoto.url}
                      alt={
                        chapterTwoPhoto.caption ||
                        `${formatSlugTitle(place.districtSlug)} regional access view`
                      }
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-link">
                        02 · When to Go &amp; Access
                      </p>
                      <h3 className="mt-1 font-sans text-base font-extrabold text-foreground">
                        Timing &amp; travel route
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {seasonSummary}
                        {accessSummary ? `. ${accessSummary}.` : "."}
                      </p>
                    </div>
                    <p className="mt-3 border-t border-rule pt-2 text-xs text-muted-foreground">
                      Photo: {chapterTwoPhoto.attribution}
                    </p>
                  </div>
                </article>
              )}

              {chapterThreePhoto && (
                <article className="flex flex-col border-2 border-border bg-surface-muted">
                  <div className="aspect-[16/10] w-full overflow-hidden border-b-2 border-border">
                    <img
                      src={chapterThreePhoto.url}
                      alt={
                        chapterThreePhoto.caption ||
                        `${place.stateCode} surrounding region`
                      }
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-link">
                        03 · On the Ground
                      </p>
                      <h3 className="mt-1 font-sans text-base font-extrabold text-foreground">
                        Entry notes &amp; preparation
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {logisticsSummary}.{" "}
                        {kn.dressCodeAndEtiquette.value ||
                          "Carry water, comfortable footwear, and respectful attire where active shrines or heritage zones operate."}
                      </p>
                    </div>
                    <p className="mt-3 border-t border-rule pt-2 text-xs text-muted-foreground">
                      Photo: {chapterThreePhoto.attribution}
                    </p>
                  </div>
                </article>
              )}
            </div>
          </section>
        )}

        {kn.historySignificance.value && (
          <div className="border-2 border-border bg-surface-muted p-4 text-base">
            <p className="font-bold">History &amp; Significance</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {kn.historySignificance.value}
            </p>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <Clock className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>Opening Hours &amp; Closed Days</span>
            </div>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              {kn.openingHours.value || "Hours vary locally (confirm at gate before visiting)"}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Closed:{" "}
              {kn.closedDays.value.length > 0
                ? kn.closedDays.value.join(", ")
                : !kn.closedDays.isUnverified
                  ? "Open daily (verify public holidays locally)"
                  : "Check weekly closure day locally"}
            </p>
          </div>

          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <IndianRupee className="h-4 w-4 text-link" aria-hidden="true" />
              <span>Entry &amp; Camera Fees</span>
            </div>
            {kn.entryFees.isUnverified || kn.entryFees.indianAdultInr === null ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {kn.entryFees.notes || "Confirm entry or parking fees at the site counter."}
              </p>
            ) : (
              <div className="mt-2 space-y-1 tabular-nums text-muted-foreground">
                <p>
                  Indian Adult:{" "}
                  {kn.entryFees.indianAdultInr === 0 ? "Free" : `₹${kn.entryFees.indianAdultInr}`}
                </p>
                {kn.entryFees.indianChildInr !== null && (
                  <p>
                    Child: {kn.entryFees.indianChildInr === 0 ? "Free" : `₹${kn.entryFees.indianChildInr}`}
                  </p>
                )}
                {kn.entryFees.foreignAdultInr !== null && (
                  <p>Foreign Adult: ₹{kn.entryFees.foreignAdultInr}</p>
                )}
                {kn.entryFees.cameraFeeInr !== null && (
                  <p>Camera: ₹{kn.entryFees.cameraFeeInr}</p>
                )}
                {kn.entryFees.notes && (
                  <p className="pt-0.5 text-sm text-muted-foreground">{kn.entryFees.notes}</p>
                )}
              </div>
            )}
          </div>

          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <Calendar className="h-4 w-4 text-info" aria-hidden="true" />
              <span>Best Season &amp; Duration</span>
            </div>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              {kn.bestSeason.label ||
                (kn.bestSeason.months.length > 0
                  ? `Months: ${kn.bestSeason.months.join(", ")}`
                  : "Year-round destination")}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Suggested visit:{" "}
              {kn.recommendedDurationMinutes.value
                ? `${kn.recommendedDurationMinutes.value} mins`
                : "60–120 mins"}
            </p>
          </div>

          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <ShieldAlert className="h-4 w-4 text-warning" aria-hidden="true" />
              <span>Permits, Safari &amp; Altitude</span>
            </div>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Permit:{" "}
              {kn.permits.required
                ? `${kn.permits.permitType} required`
                : kn.permits.permitType === "none"
                  ? "None for domestic visitors"
                  : kn.permits.permitType === "unverified"
                    ? "Check locally"
                    : `${kn.permits.permitType} (border zones)`}
            </p>
            {kn.permits.notes && (
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {kn.permits.notes}
              </p>
            )}
            {kn.permits.officialUrl && (
              <a
                href={kn.permits.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-sm font-bold text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Official Permit Portal</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {kn.altitudeMeters !== null && (
              <p className="mt-1.5 text-sm text-muted-foreground">
                Elevation: {kn.altitudeMeters}m
                {kn.acclimatizationNotes ? ` (${kn.acclimatizationNotes})` : ""}
              </p>
            )}
            {kn.safariSeasonsAndMonsoonClosures.closureNote && (
              <p className="mt-1.5 text-sm text-muted-foreground">
                {kn.safariSeasonsAndMonsoonClosures.closureNote}
              </p>
            )}
          </div>

          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <Train className="h-4 w-4 text-link" aria-hidden="true" />
              <span>Nearest Hubs &amp; Access</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Rail:{" "}
              {kn.nearestHubs.railway.isUnverified || !kn.nearestHubs.railway.name
                ? "Check district railhead"
                : `${kn.nearestHubs.railway.name} (${kn.nearestHubs.railway.distanceKm} km)`}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Airport:{" "}
              {kn.nearestHubs.airport.isUnverified || !kn.nearestHubs.airport.name
                ? "Check regional airport"
                : `${kn.nearestHubs.airport.name} (${kn.nearestHubs.airport.distanceKm} km)`}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Accessibility:{" "}
              {kn.accessibility.notes ||
                (kn.accessibility.wheelchairAccessible === null
                  ? "Ask on-site staff for step-free route details"
                  : kn.accessibility.wheelchairAccessible
                    ? "Wheelchair accessible"
                    : "Limited step-free access")}
            </p>
          </div>

          <div className="border-2 border-border bg-surface-muted p-4 text-sm">
            <div className="flex items-center gap-2 text-base font-bold">
              <Utensils className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <span>Etiquette, Food &amp; Links</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {kn.dressCodeAndEtiquette.value || "Standard local etiquette applies."}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-bold text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              {kn.darshanOrTicketBookingLinks[0]?.url && (
                <a
                  href={kn.darshanOrTicketBookingLinks[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-bold text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{kn.darshanOrTicketBookingLinks[0].label}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {kn.safetyAndAdvisories.length > 0 && (
          <div className="border-2 border-warning-border bg-warning-surface p-4 text-sm text-warning-foreground">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Official Safety Advisories</span>
            </p>
            <ul className="mt-1.5 list-disc pl-5">
              {kn.safetyAndAdvisories.map((adv, i) => (
                <li key={i}>
                  {adv.text} ({adv.source}, {adv.date})
                </li>
              ))}
            </ul>
          </div>
        )}

        {relatedVisuals.length > 0 && (
          <section aria-label="Nearby illustrated places" className="border-t-2 border-rule pt-5">
            <p className="font-sans text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
              Explore Nearby With Photos
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-foreground">
              More Places Around {formatSlugTitle(place.districtSlug)} &amp; {place.stateCode}
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedVisuals.map((rv) => (
                <Link
                  key={rv.slug}
                  href={`/places/${rv.slug}`}
                  className="group flex flex-col border-2 border-border bg-surface transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-rule bg-surface-muted">
                    <img
                      src={rv.photo.url}
                      alt={rv.photo.caption || formatPlaceName(rv.name.en)}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {formatSlugTitle(rv.districtSlug)} · {formatPlaceType(rv.type)}
                      </p>
                      <h3 className="mt-1 font-sans text-base font-extrabold text-foreground group-hover:text-link">
                        {formatPlaceName(rv.name.en)}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {rv.description ||
                          `${formatPlaceType(rv.type)} stop in ${formatSlugTitle(rv.districtSlug)}, ${rv.stateCode}.`}
                      </p>
                    </div>
                    <p className="mt-2.5 truncate text-xs text-muted-foreground">
                      Photo: {rv.photo.attribution}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
