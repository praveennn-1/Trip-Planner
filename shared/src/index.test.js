import { describe, expect, it } from "vitest";
import { haversineKm, isPointInGeoPolygon, isWithinIndiaBounds, jaroWinklerSimilarity, normalizePlaceName, } from "./geo.js";
import { IndiaCoordinatesSchema } from "./schemas.js";
describe("@bharatyatra/shared geo & validation", () => {
    it("enforces India-only coordinate bounds", () => {
        expect(isWithinIndiaBounds(77.5946, 12.9716)).toBe(true); // Bengaluru
        expect(isWithinIndiaBounds(135.7681, 35.0116)).toBe(false); // Kyoto rejected
        expect(IndiaCoordinatesSchema.safeParse([77.209, 28.6139]).success).toBe(true);
        expect(IndiaCoordinatesSchema.safeParse([2.3522, 48.8566]).success).toBe(false);
    });
    it("computes Haversine distance and point-in-polygon accurately", () => {
        const dist = haversineKm(12.9716, 77.5946, 13.0827, 80.2707); // BLR -> MAA
        expect(dist).toBeGreaterThan(280);
        expect(dist).toBeLessThan(310);
        const box = {
            type: "Polygon",
            coordinates: [
                [
                    [77.0, 12.0],
                    [78.0, 12.0],
                    [78.0, 13.5],
                    [77.0, 13.5],
                    [77.0, 12.0],
                ],
            ],
        };
        expect(isPointInGeoPolygon(77.59, 12.97, box)).toBe(true);
        expect(isPointInGeoPolygon(80.27, 13.08, box)).toBe(false);
    });
    it("computes fuzzy similarity for place deduplication", () => {
        const a = normalizePlaceName("Brihadeeswarar Temple");
        const b = normalizePlaceName("Sri Brihadisvara Temple");
        expect(jaroWinklerSimilarity(a, b)).toBeGreaterThan(0.82);
    });
});
