/**
 * Canonical enum of all 28 Indian States and 8 Union Territories.
 * Single source of truth across Search, Atlas, Planner, and API validation.
 */
export const STATES_AND_UTS = Object.freeze([
  // 28 States
  { code: "AP", slug: "andhra-pradesh", name: "Andhra Pradesh", kind: "state", region: "South", capital: "Amaravati", centroid: [79.74, 15.91], wave: 1 },
  { code: "AR", slug: "arunachal-pradesh", name: "Arunachal Pradesh", kind: "state", region: "North-East", capital: "Itanagar", centroid: [94.73, 28.22], wave: 4 },
  { code: "AS", slug: "assam", name: "Assam", kind: "state", region: "North-East", capital: "Dispur", centroid: [92.94, 26.2], wave: 4 },
  { code: "BR", slug: "bihar", name: "Bihar", kind: "state", region: "East", capital: "Patna", centroid: [85.31, 25.1], wave: 4 },
  { code: "CG", slug: "chhattisgarh", name: "Chhattisgarh", kind: "state", region: "Central", capital: "Raipur", centroid: [81.87, 21.28], wave: 3 },
  { code: "GA", slug: "goa", name: "Goa", kind: "state", region: "West", capital: "Panaji", centroid: [74.12, 15.3], wave: 2 },
  { code: "GJ", slug: "gujarat", name: "Gujarat", kind: "state", region: "West", capital: "Gandhinagar", centroid: [71.19, 22.26], wave: 2 },
  { code: "HR", slug: "haryana", name: "Haryana", kind: "state", region: "North", capital: "Chandigarh", centroid: [76.09, 29.06], wave: 3 },
  { code: "HP", slug: "himachal-pradesh", name: "Himachal Pradesh", kind: "state", region: "North", capital: "Shimla", centroid: [77.17, 31.1], wave: 3 },
  { code: "JH", slug: "jharkhand", name: "Jharkhand", kind: "state", region: "East", capital: "Ranchi", centroid: [85.28, 23.61], wave: 4 },
  { code: "KA", slug: "karnataka", name: "Karnataka", kind: "state", region: "South", capital: "Bengaluru", centroid: [75.71, 15.32], wave: 1 },
  { code: "KL", slug: "kerala", name: "Kerala", kind: "state", region: "South", capital: "Thiruvananthapuram", centroid: [76.27, 10.85], wave: 1 },
  { code: "MP", slug: "madhya-pradesh", name: "Madhya Pradesh", kind: "state", region: "Central", capital: "Bhopal", centroid: [78.66, 22.97], wave: 3 },
  { code: "MH", slug: "maharashtra", name: "Maharashtra", kind: "state", region: "West", capital: "Mumbai", centroid: [75.71, 19.75], wave: 2 },
  { code: "MN", slug: "manipur", name: "Manipur", kind: "state", region: "North-East", capital: "Imphal", centroid: [93.91, 24.66], wave: 4 },
  { code: "ML", slug: "meghalaya", name: "Meghalaya", kind: "state", region: "North-East", capital: "Shillong", centroid: [91.37, 25.47], wave: 4 },
  { code: "MZ", slug: "mizoram", name: "Mizoram", kind: "state", region: "North-East", capital: "Aizawl", centroid: [92.94, 23.16], wave: 4 },
  { code: "NL", slug: "nagaland", name: "Nagaland", kind: "state", region: "North-East", capital: "Kohima", centroid: [94.56, 26.16], wave: 4 },
  { code: "OD", slug: "odisha", name: "Odisha", kind: "state", region: "East", capital: "Bhubaneswar", centroid: [85.1, 20.95], wave: 4 },
  { code: "PB", slug: "punjab", name: "Punjab", kind: "state", region: "North", capital: "Chandigarh", centroid: [75.34, 31.15], wave: 3 },
  { code: "RJ", slug: "rajasthan", name: "Rajasthan", kind: "state", region: "West", capital: "Jaipur", centroid: [74.22, 27.02], wave: 2 },
  { code: "SK", slug: "sikkim", name: "Sikkim", kind: "state", region: "North-East", capital: "Gangtok", centroid: [88.51, 27.53], wave: 4 },
  { code: "TN", slug: "tamil-nadu", name: "Tamil Nadu", kind: "state", region: "South", capital: "Chennai", centroid: [78.66, 11.13], wave: 1 },
  { code: "TS", slug: "telangana", name: "Telangana", kind: "state", region: "South", capital: "Hyderabad", centroid: [79.02, 18.11], wave: 1 },
  { code: "TR", slug: "tripura", name: "Tripura", kind: "state", region: "North-East", capital: "Agartala", centroid: [91.99, 23.94], wave: 4 },
  { code: "UK", slug: "uttarakhand", name: "Uttarakhand", kind: "state", region: "North", capital: "Dehradun", centroid: [79.02, 30.07], wave: 3 },
  { code: "UP", slug: "uttar-pradesh", name: "Uttar Pradesh", kind: "state", region: "North", capital: "Lucknow", centroid: [80.95, 26.85], wave: 3 },
  { code: "WB", slug: "west-bengal", name: "West Bengal", kind: "state", region: "East", capital: "Kolkata", centroid: [87.86, 22.99], wave: 4 },
  // 8 Union Territories
  { code: "AN", slug: "andaman-and-nicobar-islands", name: "Andaman and Nicobar Islands", kind: "union_territory", region: "Islands", capital: "Sri Vijaya Puram", centroid: [92.72, 11.68], wave: 5 },
  { code: "CH", slug: "chandigarh", name: "Chandigarh", kind: "union_territory", region: "North", capital: "Chandigarh", centroid: [76.78, 30.73], wave: 5 },
  { code: "DH", slug: "dadra-and-nagar-haveli-and-daman-and-diu", name: "Dadra and Nagar Haveli and Daman and Diu", kind: "union_territory", region: "West", capital: "Daman", centroid: [72.83, 20.4], wave: 5 },
  { code: "DL", slug: "delhi", name: "Delhi", kind: "union_territory", region: "North", capital: "New Delhi", centroid: [77.21, 28.61], wave: 3 },
  { code: "JK", slug: "jammu-and-kashmir", name: "Jammu and Kashmir", kind: "union_territory", region: "North", capital: "Srinagar", centroid: [74.8, 34.08], wave: 5 },
  { code: "LA", slug: "ladakh", name: "Ladakh", kind: "union_territory", region: "North", capital: "Leh", centroid: [77.58, 34.15], wave: 5 },
  { code: "LD", slug: "lakshadweep", name: "Lakshadweep", kind: "union_territory", region: "Islands", capital: "Kavaratti", centroid: [72.64, 10.57], wave: 5 },
  { code: "PY", slug: "puducherry", name: "Puducherry", kind: "union_territory", region: "South", capital: "Puducherry", centroid: [79.81, 11.94], wave: 1 },
]);

export const STATE_CODE_SET = new Set(STATES_AND_UTS.map((s) => s.code));

export const STATE_BY_CODE = Object.freeze(
  Object.fromEntries(STATES_AND_UTS.map((s) => [s.code, s])),
);

export const STATE_BY_SLUG = Object.freeze(
  Object.fromEntries(STATES_AND_UTS.map((s) => [s.slug, s])),
);

const CODE_ALIASES = {
  OR: "OD",
  UA: "UK",
  DN: "DH",
  DD: "DH",
  DNH: "DH",
  DNHDD: "DH",
  TG: "TS",
  CT: "CG",
  UT: "UK",
  KJ: "RJ",
};

/**
 * Normalizes any state/UT code (case-insensitive, handles legacy aliases) to canonical 2-letter code.
 * Returns "" if empty or invalid.
 */
export function normalizeStateCode(input) {
  if (!input || typeof input !== "string") return "";
  const upper = input.trim().toUpperCase();
  if (!upper) return "";
  const mapped = CODE_ALIASES[upper] || upper;
  return STATE_CODE_SET.has(mapped) ? mapped : "";
}

/**
 * Looks up a canonical state/UT record by code or slug.
 */
export function findStateOrUt(codeOrSlug) {
  if (!codeOrSlug || typeof codeOrSlug !== "string") return null;
  const trimmed = codeOrSlug.trim();
  const byCode = STATE_BY_CODE[normalizeStateCode(trimmed)];
  if (byCode) return byCode;
  return STATE_BY_SLUG[trimmed.toLowerCase()] || null;
}

/**
 * Validates that a coordinate pair is a finite [lng, lat] tuple inside India bounds.
 */
export function isValidCoordinates(coords) {
  return (
    Array.isArray(coords) &&
    coords.length === 2 &&
    Number.isFinite(coords[0]) &&
    Number.isFinite(coords[1]) &&
    coords[0] >= 66 &&
    coords[0] <= 99 &&
    coords[1] >= 5 &&
    coords[1] <= 38.5
  );
}
