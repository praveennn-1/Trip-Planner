"use client";

import { useState } from "react";
import { STATES_AND_UTS } from "@bharatyatra/shared";
import { AlertTriangle, CheckCircle2, LocateFixed } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { StateSelectDropdown } from "@/components/ui/StateSelectDropdown";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const CATEGORIES = [
  { value: "temple_pilgrimage", label: "Temple / Shrine / Worship" },
  { value: "heritage", label: "Heritage / Monument / Ruins" },
  { value: "fort_palace", label: "Fort / Palace" },
  { value: "waterfall", label: "Waterfall" },
  { value: "nature", label: "Lake / Dam / Spring / Park / Cave" },
  { value: "beach", label: "Beach" },
  { value: "hill_station", label: "Hill / Viewpoint / Ghat Road" },
  { value: "wildlife", label: "Forest / Sanctuary / Wildlife" },
  { value: "museum", label: "Museum" },
  { value: "adventure", label: "Theme Park / Zoo / Boating / Fun" },
  { value: "market_food", label: "Market / Food Street" },
  { value: "other", label: "Other Local Place" },
];

export default function AddPlacePage() {
  const [nameEn, setNameEn] = useState("");
  const [nameLocal, setNameLocal] = useState("");
  const [type, setType] = useState("temple_pilgrimage");
  const [stateCode, setStateCode] = useState("TN");
  const [districtName, setDistrictName] = useState("");
  const [village, setVillage] = useState("");
  const [deity, setDeity] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [gpsStatus, setGpsStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [result, setResult] = useState(null);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation unavailable in this browser.");
      return;
    }
    setGpsStatus("Detecting GPS coordinates…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setGpsStatus("GPS coordinates captured.");
      },
      () => setGpsStatus("Location permission declined. Enter coordinates manually."),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setResult(null);

    if (nameEn.trim().length < 2) {
      setErrorMsg("Please enter the place name (at least 2 characters).");
      return;
    }

    const parsedLat = lat.trim() ? Number(lat) : null;
    const parsedLng = lng.trim() ? Number(lng) : null;
    if ((parsedLat !== null && !Number.isFinite(parsedLat)) || (parsedLng !== null && !Number.isFinite(parsedLng))) {
      setErrorMsg("Please enter valid numeric latitude and longitude.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/places/submissions", {
        method: "POST",
        body: JSON.stringify({
          nameEn: nameEn.trim(),
          nameLocal: nameLocal.trim() || undefined,
          type,
          stateCode,
          districtSlug: districtName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "general",
          village: village.trim() || undefined,
          deity: deity.trim() || undefined,
          lat: parsedLat ?? undefined,
          lng: parsedLng ?? undefined,
          photoUrl: photoUrl.trim() || undefined,
          description: description.trim() || undefined,
        }),
      });
      setResult(res);
      if (!res.duplicateWarning) {
        setNameEn("");
        setNameLocal("");
        setVillage("");
        setDeity("");
        setPhotoUrl("");
        setDescription("");
      }
    } catch (err) {
      setErrorMsg(err.message || "Could not submit place right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-[var(--cream)] px-[var(--edge)] py-[clamp(44px,6vh,80px)] text-[var(--ink)]">
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="border-b border-[#d9c9ac] pb-6">
          <p className="kicker">Community Contribution</p>
          <h1 className="mt-2 font-serif text-[clamp(34px,5vw,56px)] font-light leading-[1.05]">
            Add a <em>missing place</em>
          </h1>
          <p className="mt-3 text-sm font-light text-[var(--ink-soft)]">
            Know a small village temple, waterfall, shrine, ghat road, or heritage spot not on
            GOIndia yet? Submit it here. Every entry goes through duplicate checking and admin
            review before being marked Verified.
          </p>
        </div>

        {result && (
          <div
            role="status"
            className={`rounded-[18px] border p-5 text-sm ${
              result.duplicateWarning
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-emerald-300 bg-emerald-50 text-emerald-950"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {result.duplicateWarning ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold">
                  {result.duplicateWarning
                    ? "Possible duplicate found — saved for admin check"
                    : "Thank you! Your submission is queued for admin review."}
                </p>
                {result.duplicateMatch && (
                  <p className="mt-1 text-xs">
                    Similar existing place:{" "}
                    <a
                      href={`/places/${result.duplicateMatch.slug}`}
                      className="font-semibold underline"
                    >
                      {result.duplicateMatch.name}
                    </a>{" "}
                    ({result.duplicateMatch.stateCode})
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="sub-name-en" className="text-xs font-bold uppercase tracking-[0.12em]">
                  Place Name (English) *
                </label>
                <Input
                  id="sub-name-en"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Arulmigu Isakki Amman Temple"
                  required
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="sub-name-local" className="text-xs font-bold uppercase tracking-[0.12em]">
                  Local Language Name (Tamil / Hindi / etc.)
                </label>
                <Input
                  id="sub-name-local"
                  value={nameLocal}
                  onChange={(e) => setNameLocal(e.target.value)}
                  placeholder="e.g. அருள்மிகு இசக்கி அம்மன் கோவில்"
                  className="mt-1.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sub-type" className="text-xs font-bold uppercase tracking-[0.12em]">
                    Category *
                  </label>
                  <select
                    id="sub-type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-md border border-[#c9b48d] bg-white px-3 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-state" className="text-xs font-bold uppercase tracking-[0.12em]">
                    State / UT *
                  </label>
                  <div className="mt-1.5">
                    <StateSelectDropdown
                      id="sub-state"
                      variant="light"
                      value={stateCode}
                      states={STATES_AND_UTS.map((s) => ({
                        code: s.code,
                        name: { en: s.name },
                        kind: s.kind,
                      }))}
                      onChange={setStateCode}
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sub-district" className="text-xs font-bold uppercase tracking-[0.12em]">
                    District *
                  </label>
                  <Input
                    id="sub-district"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    placeholder="e.g. Tirunelveli"
                    required
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label htmlFor="sub-village" className="text-xs font-bold uppercase tracking-[0.12em]">
                    Village / Town / Locality
                  </label>
                  <Input
                    id="sub-village"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="e.g. Ambasamudram"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sub-deity" className="text-xs font-bold uppercase tracking-[0.12em]">
                  Deity (if temple/shrine)
                </label>
                <Input
                  id="sub-deity"
                  value={deity}
                  onChange={(e) => setDeity(e.target.value)}
                  placeholder="e.g. Shiva, Amman, Murugan, Ayyanar"
                  className="mt-1.5"
                />
              </div>

              <div className="space-y-2 rounded-[14px] border border-[#d9c9ac] bg-[var(--cream-2)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-[0.12em]">
                    GPS Coordinates (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8f3d1a] hover:underline"
                  >
                    <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Use my GPS</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    aria-label="Latitude"
                    placeholder="Lat (e.g. 8.7139)"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                  />
                  <Input
                    aria-label="Longitude"
                    placeholder="Lng (e.g. 77.7567)"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                  />
                </div>
                {gpsStatus && <p className="text-xs text-[var(--ink-soft)]">{gpsStatus}</p>}
              </div>

              <div>
                <label htmlFor="sub-photo" className="text-xs font-bold uppercase tracking-[0.12em]">
                  Photo URL (https:// only, optional)
                </label>
                <Input
                  id="sub-photo"
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://commons.wikimedia.org/..."
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="sub-desc" className="text-xs font-bold uppercase tracking-[0.12em]">
                  Details, Timings &amp; Local Notes
                </label>
                <textarea
                  id="sub-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share honest local details, landmark directions, or known festival dates."
                  className="mt-1.5 w-full rounded-md border border-[#c9b48d] bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#b4552d]"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm text-rose-700">
                  {errorMsg}
                </p>
              )}

              <Button type="submit" variant="saffron" className="w-full" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Place for Review"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
