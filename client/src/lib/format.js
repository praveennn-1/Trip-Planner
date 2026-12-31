const TYPE_LABELS = {
    heritage: "Heritage",
    temple_pilgrimage: "Temple & Pilgrimage",
    wildlife: "Wildlife",
    fort_palace: "Forts & Palaces",
    beach: "Beaches",
    waterfall: "Waterfalls",
    museum: "Museums",
    nature: "Nature & Lakes",
    hill_station: "Hill Station",
};
const TIER_LABELS = {
    tier1_hero: "Verified guide",
    tier2_standard: "Checked entry",
    tier3_long_tail: "Needs local check",
};
/**
 * Formats lowercase hyphen/underscore slugs (e.g. "pathanamthitta", "new-delhi") into clean Title Case.
 */
export function formatSlugTitle(raw) {
    if (!raw)
        return "";
    return raw
        .trim()
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(" ");
}
/**
 * Formats an internal place type enum into clear traveler-facing copy.
 */
export function formatPlaceType(type) {
    if (!type)
        return "Place";
    return TYPE_LABELS[type] ?? formatSlugTitle(type);
}
/**
 * Formats verification tier enums for badge labels.
 */
export function formatTierLabel(tier) {
    if (!tier)
        return "Needs local check";
    return TIER_LABELS[tier] ?? formatSlugTitle(tier);
}
const MINOR_WORDS = new Set(["of", "the", "and", "in", "at", "on", "to", "for", "by", "from"]);
/**
 * Ensures proper display casing on place names while keeping minor prepositions lowercase mid-title.
 */
export function formatPlaceName(name) {
    const raw = typeof name === "string" ? name : name?.en || "";
    const trimmed = String(raw).trim();
    if (!trimmed)
        return "";
    return trimmed
        .split(/\s+/)
        .map((word, idx) => {
        if (idx > 0 && MINOR_WORDS.has(word.toLowerCase())) {
            return word.toLowerCase();
        }
        if (/^[a-z]/.test(word)) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word;
    })
        .join(" ");
}
