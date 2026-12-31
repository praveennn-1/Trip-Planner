import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { createApp } from "../app.js";
import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { ingestPlacesBatch } from "../services/ingestionService.js";
import { PlaceModel } from "../models/Place.js";
import { UserModel } from "../models/User.js";
describe("Data Platform: Ingestion, Polygon Validation, Dedupe, Tiers & Error Queue", () => {
    const app = createApp();
    beforeAll(async () => {
        await connectMongo();
        await seedIndiaGeography();
    }, 60_000);
    afterAll(async () => {
        await disconnectMongo();
    });
    it("validates polygons, deduplicates fuzzy+geo matches, summarizes Tier 2 from 2+ sources, and flags unverified fields", async () => {
        const job = await ingestPlacesBatch("wikidata_wikipedia", [
            {
                nameEn: "Brihadeeswarar Temple",
                nameTa: "பெருவுடையார் கோயில்",
                type: "temple_pilgrimage",
                tags: ["unesco", "chola"],
                coordinates: [79.1318, 10.7828], // Thanjavur, TN
                suggestedTier: "tier2_standard",
                externalIds: { wikidataId: "Q213294" },
                sources: [
                    {
                        source: "wikidata",
                        sourceUrl: "https://www.wikidata.org/wiki/Q213294",
                        license: "CC0-1.0",
                        excerpt: "11th-century Chola temple in Thanjavur built by Rajaraja I.",
                    },
                    {
                        source: "wikipedia",
                        sourceUrl: "https://en.wikipedia.org/wiki/Brihadisvara_Temple",
                        license: "CC-BY-SA-4.0",
                        excerpt: "Part of the UNESCO Great Living Chola Temples.",
                    },
                ],
            },
            {
                // Fuzzy + geo duplicate within 500m
                nameEn: "Sri Brihadisvara Temple",
                type: "temple_pilgrimage",
                tags: ["heritage"],
                coordinates: [79.132, 10.783],
                suggestedTier: "tier3_long_tail",
                externalIds: { osmId: "way/123456" },
                sources: [
                    {
                        source: "osm_overpass",
                        sourceUrl: "https://www.openstreetmap.org/way/123456",
                        license: "ODbL-1.0",
                    },
                ],
            },
            {
                // Foreign coordinate must be quarantined
                nameEn: "Eiffel Tower",
                type: "heritage",
                tags: ["foreign"],
                coordinates: [2.2945, 48.8584],
                suggestedTier: "tier3_long_tail",
                externalIds: {},
                sources: [{ source: "osm_overpass", sourceUrl: null, license: "ODbL-1.0" }],
            },
        ]);
        expect(job.stats.inserted).toBe(1);
        expect(job.stats.deduplicated).toBe(1);
        expect(job.stats.rejectedPolygon).toBe(1);
        expect(job.quarantinedRecords[0].name).toBe("Eiffel Tower");
        const place = await PlaceModel.findOne({ "externalIds.wikidataId": "Q213294" }).lean();
        expect(place).toBeTruthy();
        expect(place.stateCode).toBe("TN");
        expect(place.aiSummarizedFromSources).toBe(true);
        expect(place.keyNotes.entryFees.isUnverified).toBe(true);
        expect(place.keyNotes.openingHours.isUnverified).toBe(true);
        expect(place.sourceRecords.length).toBe(3);
    });
    it("supports public error reporting and editor tier promotion by curation wave", async () => {
        const place = await PlaceModel.findOne({ "externalIds.wikidataId": "Q213294" });
        expect(place).toBeTruthy();
        const reportRes = await request(app)
            .post(`/api/v1/places/${place._id.toString()}/report-error`)
            .send({
            field: "openingHours",
            currentValue: "Unverified",
            suggestedValue: "06:00 - 12:30, 16:00 - 20:30",
            note: "Verified at temple notice board",
        });
        expect(reportRes.status).toBe(201);
        const reg = await request(app).post("/api/v1/auth/register").send({
            name: "Wave Editor",
            email: "waveeditor@bharatyatra.example",
            password: "Password123",
        });
        await UserModel.updateOne({ email: "waveeditor@bharatyatra.example" }, { $set: { role: "editor" } });
        const token = reg.body.accessToken;
        const queueRes = await request(app)
            .get("/api/v1/admin/tier-promotions?wave=1")
            .set("Authorization", `Bearer ${token}`);
        expect(queueRes.status).toBe(200);
        expect(queueRes.body.items.length).toBeGreaterThanOrEqual(1);
        const promoteRes = await request(app)
            .post(`/api/v1/admin/tier-promotions/${place._id.toString()}/promote`)
            .set("Authorization", `Bearer ${token}`)
            .send({ targetTier: "tier1_hero" });
        expect(promoteRes.status).toBe(200);
        expect(promoteRes.body.place.verificationTier).toBe("tier1_hero");
        expect(promoteRes.body.place.verificationStatus).toBe("verified");
        const reportsRes = await request(app)
            .get("/api/v1/admin/error-reports?status=open")
            .set("Authorization", `Bearer ${token}`);
        expect(reportsRes.status).toBe(200);
        expect(reportsRes.body.items.length).toBeGreaterThanOrEqual(1);
    });
});
