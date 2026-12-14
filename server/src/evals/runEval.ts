import { connectMongo, disconnectMongo } from "../db/mongo.js";
import { disconnectRedis } from "../db/redis.js";
import { bootstrapAllData } from "../seeds/bootstrapDev.js";
import { PlaceModel } from "../models/Place.js";
import { generateGroundedTrip } from "../services/tripService.js";

const SAMPLE_DESTINATIONS = [
  { stateCode: "RJ", originCity: "Delhi", days: 3, theme: "heritage" as const, travelStyle: "mid" as const },
  { stateCode: "KL", originCity: "Bengaluru", days: 3, theme: "nature" as const, travelStyle: "mid" as const },
  { stateCode: "TN", originCity: "Chennai", days: 3, theme: "pilgrimage" as const, travelStyle: "budget" as const },
  { stateCode: "KA", originCity: "Bengaluru", days: 2, theme: "heritage" as const, travelStyle: "mid" as const },
  { stateCode: "GA", originCity: "Mumbai", days: 3, theme: "road_trip" as const, travelStyle: "mid" as const },
  { stateCode: "MH", originCity: "Pune", days: 2, theme: "heritage" as const, travelStyle: "budget" as const },
  { stateCode: "DL", originCity: "Jaipur", days: 2, theme: "family" as const, travelStyle: "mid" as const },
  { stateCode: "UP", originCity: "Delhi", days: 3, theme: "heritage" as const, travelStyle: "mid" as const },
  { stateCode: "WB", originCity: "Kolkata", days: 2, theme: "family" as const, travelStyle: "budget" as const },
  { stateCode: "HP", originCity: "Chandigarh", days: 4, theme: "nature" as const, travelStyle: "mid" as const },
];

async function runEval() {
  process.env.USE_IN_MEMORY_DB = "true";
  process.env.AI_PROVIDER = "mock";
  await connectMongo();
  await bootstrapAllData();

  let passed = 0;
  let totalStops = 0;
  let hallucinatedStops = 0;

  for (const dest of SAMPLE_DESTINATIONS) {
    const trip = await generateGroundedTrip(
      {
        stateCode: dest.stateCode,
        originCity: dest.originCity,
        days: dest.days,
        adults: 2,
        children: 0,
        seniors: 0,
        travelStyle: dest.travelStyle,
        season: "shoulder",
        intercityMode: "train_3ac",
        theme: dest.theme,
        dietary: "none",
        wheelchairAccessible: false,
        mustIncludePlaceIds: [],
      },
      null,
    );

    const stopIds = trip.days.flatMap((d) => d.stops.map((s) => s.placeId));
    const dbCount = await PlaceModel.countDocuments({ _id: { $in: stopIds } });
    totalStops += stopIds.length;
    hallucinatedStops += Math.max(0, stopIds.length - dbCount);

    const costObj = trip.costEstimate as { totalGroup?: { low: number; high: number } } | undefined;
    const lowInr = costObj?.totalGroup?.low ?? 0;
    const highInr = costObj?.totalGroup?.high ?? 0;

    const schemaOk =
      Boolean(trip.title) &&
      trip.days.length > 0 &&
      stopIds.length > 0 &&
      lowInr > 0 &&
      highInr >= lowInr;

    if (schemaOk && dbCount === stopIds.length) {
      passed++;
    }
    console.log(
      `[EVAL] ${dest.stateCode} (${dest.days}d ${dest.theme}): stops=${stopIds.length} grounded=${dbCount}/${stopIds.length} range=₹${lowInr}-₹${highInr}`,
    );
  }

  console.log(
    `[EVAL SUMMARY] passed=${passed}/${SAMPLE_DESTINATIONS.length} totalStops=${totalStops} hallucinated=${hallucinatedStops}`,
  );

  await disconnectRedis();
  await disconnectMongo();

  if (passed !== SAMPLE_DESTINATIONS.length || hallucinatedStops > 0) {
    process.exit(1);
  }
}

runEval().catch((err) => {
  console.error("[EVAL FAILED]", err);
  process.exit(1);
});
