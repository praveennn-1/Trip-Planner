export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.INTERNAL_API_BASE_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      "http://localhost:4000/api/v1"
    );
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api/v1";
}

export interface StateUtItem {
  _id: string;
  code: string;
  isoCode: string;
  slug: string;
  name: { en: string; ta?: string; hi?: string };
  kind: "state" | "union_territory";
  curationWave: 1 | 2 | 3 | 4 | 5;
  region: string;
  capital: string;
  centroid: { type: "Point"; coordinates: [number, number] };
  bbox: [number, number, number, number];
  overview: string;
  bestMonths: number[];
  languages: string[];
  districtCount?: number;
  boundaryProvenance: {
    source: string;
    license: string;
    legalReviewStatus: "pending_review" | "approved";
    legalReviewNote: string;
  };
}

export interface DistrictItem {
  _id: string;
  stateCode: string;
  slug: string;
  name: { en: string; ta?: string; hi?: string };
  cityTier: "metro" | "tier2" | "tier3" | "rural";
  headquarters: string | null;
  lgdCode: string | null;
  centroid: { type: "Point"; coordinates: [number, number] };
  curationWave: number;
  status: string;
}

export interface PlaceItem {
  _id: string;
  slug: string;
  name: { en: string; ta?: string; hi?: string; local?: string };
  type: string;
  tags: string[];
  stateCode: string;
  districtSlug: string;
  location: { type: "Point"; coordinates: [number, number] };
  polygonValidated: boolean;
  verificationTier: "tier1_hero" | "tier2_standard" | "tier3_long_tail";
  verificationStatus: "verified" | "auto_checked" | "needs_verification" | "archived";
  curationWave: number;
  photos: Array<{
    url: string;
    caption: string;
    attribution: string;
    license: string;
    sourceUrl: string | null;
  }>;
  keyNotes: {
    description: { value: string | null };
    historySignificance: { value: string | null };
    bestSeason: { months: number[]; label: string | null };
    bestTimeOfDay: { value: string | null };
    openingHours: { value: string | null; isUnverified: boolean };
    closedDays: { value: string[]; isUnverified: boolean };
    entryFees: {
      indianAdultInr: number | null;
      indianChildInr: number | null;
      foreignAdultInr: number | null;
      cameraFeeInr: number | null;
      notes: string | null;
      isUnverified: boolean;
    };
    recommendedDurationMinutes: { value: number | null };
    crowdLevelByMonth: Record<string, string>;
    dressCodeAndEtiquette: { value: string | null };
    darshanOrTicketBookingLinks: Array<{ label: string; url: string; official: boolean }>;
    safariSeasonsAndMonsoonClosures: { openMonths: number[]; closureNote: string | null };
    permits: {
      required: boolean;
      permitType: string;
      notes: string | null;
      officialUrl: string | null;
    };
    altitudeMeters: number | null;
    acclimatizationNotes: string | null;
    accessibility: {
      wheelchairAccessible: boolean | null;
      stepFree: boolean | null;
      notes: string | null;
    };
    safetyAndAdvisories: Array<{
      text: string;
      source: string;
      sourceUrl: string | null;
      date: string;
    }>;
    nearestHubs: {
      railway: { name: string | null; distanceKm: number | null; isUnverified: boolean };
      busStand: { name: string | null; distanceKm: number | null; isUnverified: boolean };
      airport: { name: string | null; distanceKm: number | null; isUnverified: boolean };
    };
    howToReach: Array<{
      mode: string;
      summary: string;
      approxDurationMinutes: number | null;
      approxCostInr: number | null;
      isUnverified: boolean;
    }>;
    nearbyFood: Array<{
      name: string;
      cuisine: string;
      dietaryTags: string[];
      approxCostForTwoInr: number | null;
      isUnverified: boolean;
    }>;
    facilities: string[];
    festivals: Array<{ name: string; month: number; notes: string }>;
    localTips: string[];
  };
  sourceRecords: Array<{
    source: string;
    sourceUrl: string | null;
    license: string;
    fetchedAt: string;
    lastVerified: string | null;
  }>;
  aiSummarizedFromSources: boolean;
  lastVerified: string | null;
}

export interface RelatedVisualItem {
  slug: string;
  name: { en: string; ta?: string; hi?: string };
  districtSlug: string;
  stateCode: string;
  type: string;
  description: string | null;
  photo: PlaceItem["photos"][number];
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { token?: string | null; revalidate?: number },
): Promise<T> {
  const base = getApiBaseUrl();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (init?.token) {
    headers.set("Authorization", `Bearer ${init.token}`);
  }

  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    credentials: "include",
    next: init?.revalidate !== undefined ? { revalidate: init.revalidate } : undefined,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg = errBody?.error?.message || `API error ${res.status}`;
    throw new Error(msg);
  }
  return (await res.json()) as T;
}
