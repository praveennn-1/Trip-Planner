"use client";

import { useState } from "react";
import { ExternalLink, Flag, Scale } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { useAppStore } from "@/store/useAppStore";
import { isValidCoordinates } from "@bharatyatra/shared";
import { OriginExpenseCalculator } from "@/components/places/OriginExpenseCalculator";
import { PlaceCardImage } from "@/components/places/PlaceCardImage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const TABS = [
  { id: "overview", label: "Overview & Timings" },
  { id: "travel", label: "Travel & Expenses" },
  { id: "hotels", label: "Hotels & Lodges" },
  { id: "food", label: "Food & Restaurants" },
  { id: "shops", label: "Nearby Shops" },
  { id: "gallery", label: "Gallery" },
];

export function PlaceKeyNotesCard({ place, relatedVisuals = [] }) {
  const { compareSlugs, toggleCompareSlug, accessToken } = useAppStore();
  const isCompared = compareSlugs.includes(place.slug);

  const [activeTab, setActiveTab] = useState("overview");
  const [reportOpen, setReportOpen] = useState(false);
  const [field, setField] = useState("entryFees");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [note, setNote] = useState("");
  const [reportStatus, setReportStatus] = useState(null);

  const submitReport = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/places/${place._id}/report-error`, {
        method: "POST",
        token: accessToken,
        body: JSON.stringify({ field, suggestedValue, note }),
      });
      setReportStatus("Submitted to our editorial review queue. Thank you.");
      setSuggestedValue("");
      setNote("");
    } catch (err) {
      setReportStatus(err.message);
    }
  };

  const kn = place?.keyNotes || {};
  const district = formatSlugTitle(place?.districtSlug || "");
  const placeTitle = formatPlaceName(place?.name?.en || place?.slug || "Destination");
  const safeCoords = isValidCoordinates(place?.location?.coordinates)
    ? place.location.coordinates
    : [78.9629, 21.5937];
  const [lng, lat] = safeCoords;
  const leadPhoto = place?.photos?.[0];
  const fees = kn.entryFees || {};
  const isFreeEntry =
    fees.indianAdultInr === 0 ||
    (fees.indianAdultInr == null && fees.foreignAdultInr == null);

  const seasonSummary =
    kn.bestSeason?.label ||
    (kn.bestSeason?.months?.length > 0
      ? `Recommended months: ${kn.bestSeason.months.join(", ")}`
      : "Suitable across winter and shoulder months; verify monsoon conditions locally.");

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#ddcdaa] bg-[var(--cream-2)] text-[var(--ink)]">
      {/* Hero Banner */}
      {leadPhoto?.url && (
        <div className="relative h-72 w-full overflow-hidden border-b border-[#d3bf98] md:h-96">
          <PlaceCardImage
            src={leadPhoto.url}
            placeName={placeTitle}
            fallbackLabel={district || place.stateCode}
            alt={`${placeTitle}, ${district}, ${place.stateCode}`}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Title & Action Header */}
      <div className="border-b border-[#d3bf98] p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#c9b48d] px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                {place.region || "India"} · {place.stateCode}
              </span>
              {(place.categories?.length ? place.categories : [formatPlaceType(place.type)]).map(
                (cat) => (
                  <span
                    key={cat}
                    className="rounded-full border border-[#c9b48d] px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-soft)]"
                  >
                    {cat}
                  </span>
                ),
              )}
            </div>
            <h1 className="mt-3 font-serif text-[clamp(34px,4.5vw,56px)] font-light leading-[1.06] text-[var(--ink)]">
              {placeTitle}
            </h1>
            <p className="mt-2 max-w-3xl text-base font-light leading-relaxed text-[var(--ink-soft)]">
              {kn.description?.value ||
                `${placeTitle} is a ${formatPlaceType(place.type).toLowerCase()} destination in ${district}, ${place.stateCode}.`}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => toggleCompareSlug(place.slug)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs uppercase tracking-[0.16em] transition-colors ${
                isCompared
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--cream)]"
                  : "border-[#c9b48d] text-[var(--ink)] hover:border-[var(--copper)]"
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isCompared ? "In Compare" : "Compare"}</span>
            </button>

            <Dialog open={reportOpen} onOpenChange={setReportOpen}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full border border-[#c9b48d] px-4 py-2 text-xs uppercase tracking-[0.16em] text-[var(--ink)] transition-colors hover:border-[var(--copper)]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Report Error</span>
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Report Outdated Place Info</DialogTitle>
                <DialogDescription>
                  Submit verified corrections for {placeTitle}.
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
                      className="mt-1 h-10 w-full rounded-full border border-[#c9b48d] bg-[var(--cream)] px-3 text-sm"
                    >
                      <option value="openingHours">Opening Hours</option>
                      <option value="entryFees">Entry &amp; Camera Fees</option>
                      <option value="closedDays">Closed Days</option>
                      <option value="permits">Permits</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="report-value" className="text-xs font-bold">
                      Suggested Value
                    </label>
                    <Input
                      id="report-value"
                      value={suggestedValue}
                      onChange={(e) => setSuggestedValue(e.target.value)}
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label htmlFor="report-note" className="text-xs font-bold">
                      Notes
                    </label>
                    <Input
                      id="report-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <button type="submit" className="ditto-btn w-full">
                    Submit Correction
                  </button>
                  {reportStatus && <p className="text-xs font-medium">{reportStatus}</p>}
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* 6 Editorial Tabs */}
        <div
          role="tablist"
          aria-label="Destination information sections"
          className="mt-7 flex flex-wrap gap-2"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                activeTab === t.id
                  ? "border-[var(--copper)] bg-[var(--copper)] text-[#fdf6ea]"
                  : "border-[#c9b48d] bg-transparent text-[var(--ink)] hover:border-[var(--copper)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6 md:p-8">
        {activeTab === "overview" && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--copper-deep)]">
                Timings &amp; Peak Hours
              </p>
              <p className="mt-2 font-serif text-xl text-[var(--ink)]">
                {kn.openingHours?.value || "08:30 AM – 05:30 PM"}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-soft)]">
                Closed:{" "}
                {kn.closedDays?.value?.length > 0 ? kn.closedDays.value.join(", ") : "Open daily"}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Duration:{" "}
                {kn.recommendedDurationMinutes?.min
                  ? `${kn.recommendedDurationMinutes.min}–${kn.recommendedDurationMinutes.max} min`
                  : "2–3 hours"}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Peak hours: {place.peakHours || "10:00 AM – 01:30 PM"}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--copper-deep)]">
                Entry &amp; Camera Fees
              </p>
              {isFreeEntry ? (
                <p className="mt-2 font-serif text-2xl text-[var(--ink)]">Free Entry</p>
              ) : (
                <div className="mt-2 space-y-1 text-sm tabular-nums text-[var(--ink)]">
                  <p>Indian Adult: ₹{fees.indianAdultInr ?? "Free"}</p>
                  <p>Child / Student: ₹{fees.indianChildInr ?? 0}</p>
                  <p>Foreign National: ₹{fees.foreignAdultInr ?? "Standard rate"}</p>
                  <p>Camera / Video: ₹{fees.cameraFeeInr ?? 0}</p>
                </div>
              )}
              <p className="mt-2 text-xs text-[var(--ink-soft)]">{seasonSummary}</p>
            </div>

            <div className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--copper-deep)]">
                Rules, Permits &amp; Access
              </p>
              <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--ink-soft)]">
                <p>
                  Dress code: {kn.dressCode?.value || "Modest attire recommended at shrines"}
                </p>
                <p>
                  Photography: {kn.photographyRules?.value || "Permitted outdoors; check interiors"}
                </p>
                <p>
                  Permit:{" "}
                  {kn.permits?.required
                    ? kn.permits.permitName || "Permit required (check local ILP/entry)"
                    : "No special permit required"}
                </p>
                <p>
                  Wheelchair:{" "}
                  {kn.accessibility?.wheelchairAccessible ? "Accessible paths available" : "Partial steps"}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[var(--copper-deep)] underline underline-offset-4"
                >
                  Open in Google Maps <ExternalLink className="h-3 w-3" />
                </a>
                {kn.officialBookingUrl?.value && (
                  <a
                    href={kn.officialBookingUrl.value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--copper-deep)] underline underline-offset-4"
                  >
                    Official Booking <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "travel" && (
          <OriginExpenseCalculator slug={place.slug} placeName={placeTitle} />
        )}

        {activeTab === "hotels" && (
          <div className="grid gap-5 md:grid-cols-3">
            {(place.hotels ?? []).map((h) => (
              <div
                key={h.name}
                className="flex flex-col justify-between rounded-[20px] border border-[#ddcdaa] bg-[var(--cream)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                    <span>{h.tier.replace(/_/g, " ")}</span>
                    <span>★ {h.rating} · {h.distanceKm} km</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-normal text-[var(--ink)]">
                    {h.name}
                  </h3>
                  <p className="mt-2 font-serif text-xl tabular-nums text-[var(--ink)]">
                    ₹{h.pricePerNightInr.toLocaleString("en-IN")} / night
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(h.amenities ?? []).map((a) => (
                      <span
                        key={a}
                        className="rounded-full border border-[#d9c9ac] px-2.5 py-0.5 text-[11px] text-[var(--ink-soft)]"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
                <a
                  href={h.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ditto-btn mt-5 w-full !min-h-[44px] !py-2.5 text-center"
                >
                  Book Room →
                </a>
              </div>
            ))}
          </div>
        )}

        {activeTab === "food" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-normal text-[var(--ink)]">
                Must-Try Local Dishes
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                {(place.bestFood ?? []).map((d) => (
                  <div
                    key={d.dish}
                    className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-4"
                  >
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                      {d.dietary === "veg" ? "Vegetarian" : d.dietary === "non_veg" ? "Non-Veg" : "Veg / Non-Veg"}
                    </p>
                    <p className="mt-1 font-serif text-xl text-[var(--ink)]">{d.dish}</p>
                    <p className="mt-1 text-xs tabular-nums text-[var(--ink-soft)]">
                      Avg ₹{d.avgCostInr} per plate
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-normal text-[var(--ink)]">
                Nearby Restaurants &amp; Cafes
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                {(place.restaurants ?? []).map((r) => (
                  <div
                    key={r.name}
                    className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-5"
                  >
                    <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[var(--copper-deep)]">
                      <span>{r.dietary === "veg" ? "Pure Veg" : "Veg & Non-Veg"}</span>
                      <span>★ {r.rating} · {r.distanceKm} km</span>
                    </div>
                    <h3 className="mt-2 font-serif text-2xl font-normal text-[var(--ink)]">
                      {r.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--ink-soft)]">{r.cuisine}</p>
                    <p className="mt-2 text-xs tabular-nums text-[var(--ink)]">
                      ₹{r.priceForTwoInr} for two · {r.hours}
                    </p>
                    {r.mustTryDishes?.length > 0 && (
                      <p className="mt-2 text-xs text-[var(--ink-soft)]">
                        Try: {r.mustTryDishes.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "shops" && (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              {(place.shops ?? []).map((s) => (
                <div
                  key={s.name}
                  className="rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-5"
                >
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                    {s.marketName} · {s.distanceKm} km
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink)]">
                    {s.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--ink-soft)]">Timings: {s.timings}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(s.specialties ?? []).map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-[#d9c9ac] px-3 py-1 text-xs text-[var(--ink)]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {relatedVisuals.length > 0 && (
              <div>
                <h2 className="font-serif text-2xl font-normal text-[var(--ink)]">
                  Nearby Tourist Places
                </h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedVisuals.slice(0, 5).map((item) => (
                    <Link
                      key={item.slug}
                      href={`/places/${item.slug}`}
                      className="block rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)] p-4 transition-colors hover:border-[var(--copper)]"
                    >
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                        {formatPlaceType(item.type)} · {item.stateCode}
                      </p>
                      <p className="mt-1 font-serif text-xl text-[var(--ink)]">
                        {formatPlaceName(item.name?.en ?? item.name)}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-soft)]">
                        {item.note}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "gallery" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(place.photos ?? []).length === 0 ? (
              <p className="text-sm text-[var(--ink-soft)]">
                Verified place-specific gallery images are being updated for {placeTitle}.
              </p>
            ) : (
              place.photos.map((ph, i) => (
                <figure
                  key={`${ph.url}-${i}`}
                  className="overflow-hidden rounded-[18px] border border-[#ddcdaa] bg-[var(--cream)]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <PlaceCardImage
                      src={ph.url}
                      placeName={placeTitle}
                      fallbackLabel={district || place.stateCode}
                      alt={`${placeTitle}, ${district}, ${place.stateCode}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <figcaption className="p-3 text-xs text-[var(--ink-soft)]">
                    {ph.attribution} ({ph.license})
                  </figcaption>
                </figure>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
