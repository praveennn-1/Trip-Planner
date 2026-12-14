export type LocaleCode = "en" | "ta" | "hi";

export type UserRole = "user" | "editor" | "admin";

export type CurationWave = 1 | 2 | 3 | 4 | 5;

export type VerificationTier = "tier1_hero" | "tier2_standard" | "tier3_long_tail";

export type VerificationStatus =
  | "verified"
  | "auto_checked"
  | "needs_verification"
  | "archived";

export type CityTier = "metro" | "tier2" | "tier3" | "rural";

export type SeasonType = "peak" | "shoulder" | "off" | "festival_surge" | "monsoon";

export type TravelStyle = "budget" | "mid" | "premium";

export type IntercityMode =
  | "train_sleeper"
  | "train_3ac"
  | "train_2ac"
  | "bus_state"
  | "bus_private"
  | "flight_indicative"
  | "cab"
  | "self_drive";

export type PlaceType =
  | "heritage"
  | "temple_pilgrimage"
  | "wildlife"
  | "beach"
  | "hill_station"
  | "waterfall"
  | "museum"
  | "fort_palace"
  | "nature"
  | "market_food"
  | "adventure"
  | "other";

export type TripDurationBucket =
  | "half_day"
  | "1_day"
  | "weekend"
  | "3_day"
  | "5_day"
  | "7_day"
  | "10_day"
  | "14_day"
  | "30_day";

export type TripTheme =
  | "pilgrimage"
  | "road_trip"
  | "train_journey"
  | "wildlife"
  | "honeymoon"
  | "budget"
  | "family"
  | "senior"
  | "solo"
  | "heritage"
  | "nature";

export interface FieldProvenance {
  source: string;
  sourceUrl: string | null;
  license: string;
  fetchedAt: string;
  lastVerified: string | null;
}

export interface LocalizedText {
  en: string;
  ta?: string;
  hi?: string;
  local?: string;
}

export interface GeoPoint {
  type: "Point";
  coordinates: [number, number]; // [lng, lat]
}

export interface GeoPolygon {
  type: "Polygon" | "MultiPolygon";
  coordinates: number[][][] | number[][][][];
}

export interface InrRange {
  low: number;
  high: number;
}

export interface CostBreakdownOutput {
  currency: "INR";
  stay: InrRange;
  food: InrRange;
  intercityTransport: InrRange;
  localTransport: InrRange;
  entryFees: InrRange;
  activitiesGuides: InrRange;
  buffer10Pct: InrRange;
  totalGroup: InrRange;
  perPerson: InrRange;
  perDayGroup: InrRange;
  confidence: "high" | "medium" | "low";
  assumptions: string[];
  bookingDeepLinks: {
    trainsUrl: string;
    busesUrl: string;
    flightsUrl: string;
    staysUrl: string;
  };
}
