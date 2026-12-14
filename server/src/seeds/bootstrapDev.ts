import { FestivalModel } from "../models/Festival.js";
import { seedIndiaGeography } from "../services/geoService.js";
import { runNationwideImport } from "../services/nationwideImportService.js";
import { seedCostRateTables } from "../services/costEngineService.js";
import { seedCuratedTripsForAllStates } from "../services/tripService.js";
import { logger } from "../utils/logger.js";

const FESTIVALS_SEED = [
  {
    slug: "pongal-tamil-nadu-2027",
    name: "Pongal Harvest Festival",
    stateCodes: ["TN", "PY"],
    month: 1,
    startDate: "2027-01-14",
    endDate: "2027-01-17",
    isLongWeekend: true,
    crowdImpact: "peak",
    recommendedSeason: "festival_surge",
    notes: "Major harvest festival across Tamil Nadu & Puducherry; book intercity trains early.",
  },
  {
    slug: "republic-day-long-weekend-2027",
    name: "Republic Day Long Weekend",
    stateCodes: ["DL", "RJ", "UP", "GA", "KA", "KL"],
    month: 1,
    startDate: "2027-01-23",
    endDate: "2027-01-26",
    isLongWeekend: true,
    crowdImpact: "high",
    recommendedSeason: "peak",
    notes: "Ideal 4-day winter escape window across Rajasthan, Goa, Kerala, and Delhi.",
  },
  {
    slug: "holi-braj-rajasthan-2027",
    name: "Holi & Lathmar Holi",
    stateCodes: ["UP", "RJ", "DL", "HR"],
    month: 3,
    startDate: "2027-03-20",
    endDate: "2027-03-22",
    isLongWeekend: true,
    crowdImpact: "peak",
    recommendedSeason: "festival_surge",
    notes: "Mathura, Vrindavan, Barsana, and Jaipur see peak cultural crowds.",
  },
  {
    slug: "onam-kerala-2027",
    name: "Onam & Snake Boat Races",
    stateCodes: ["KL"],
    month: 9,
    startDate: "2027-09-10",
    endDate: "2027-09-14",
    isLongWeekend: true,
    crowdImpact: "high",
    recommendedSeason: "festival_surge",
    notes: "Post-monsoon greenery across Kerala backwaters and Alappuzha.",
  },
  {
    slug: "durga-puja-bengal-2027",
    name: "Durga Puja & Navratri",
    stateCodes: ["WB", "GJ", "OD", "AS", "TR"],
    month: 10,
    startDate: "2027-10-06",
    endDate: "2027-10-10",
    isLongWeekend: true,
    crowdImpact: "peak",
    recommendedSeason: "festival_surge",
    notes: "UNESCO Intangible Heritage celebrations in Kolkata and Garba nights in Gujarat.",
  },
  {
    slug: "hornbill-nagaland-2026",
    name: "Hornbill Festival",
    stateCodes: ["NL"],
    month: 12,
    startDate: "2026-12-01",
    endDate: "2026-12-10",
    isLongWeekend: false,
    crowdImpact: "peak",
    recommendedSeason: "festival_surge",
    notes: "Kisama Heritage Village near Kohima; Inner Line Permit (ILP) required for domestic visitors.",
  },
  {
    slug: "rann-utsav-kutch-2026",
    name: "Rann Utsav",
    stateCodes: ["GJ"],
    month: 12,
    startDate: "2026-12-18",
    endDate: "2026-12-27",
    isLongWeekend: true,
    crowdImpact: "high",
    recommendedSeason: "peak",
    notes: "White Rann of Kutch full-moon desert festival; permit required at Bhirandiyara checkpost.",
  },
];

export async function seedFestivals(): Promise<number> {
  for (const f of FESTIVALS_SEED) {
    await FestivalModel.updateOne({ slug: f.slug }, { $setOnInsert: f }, { upsert: true });
  }
  return FestivalModel.countDocuments();
}

export async function bootstrapAllData(): Promise<void> {
  await seedIndiaGeography();
  await runNationwideImport();
  await seedCostRateTables();
  await seedCuratedTripsForAllStates();
  await seedFestivals();
  logger.info("BharatYatra bootstrap data ready");
}
