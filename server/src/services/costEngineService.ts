import type {
  CityTier,
  CostBreakdownOutput,
  InrRange,
  IntercityMode,
  SeasonType,
  TravelStyle,
} from "@bharatyatra/shared";
import { CostRateTableModel, type ICostRateTable } from "../models/CostRateTable.js";
import { PlaceModel } from "../models/Place.js";
import { AppError } from "../utils/errors.js";

const BASE_BY_TIER_STYLE: Record<
  CityTier,
  Record<
    TravelStyle,
    {
      stay: [number, number];
      food: [number, number];
      local: [number, number];
      activities: [number, number];
    }
  >
> = {
  metro: {
    budget: { stay: [1200, 2200], food: [500, 900], local: [350, 700], activities: [200, 500] },
    mid: { stay: [3200, 5800], food: [1100, 1900], local: [800, 1500], activities: [600, 1400] },
    premium: { stay: [8500, 16000], food: [2400, 4500], local: [2000, 3800], activities: [1800, 4000] },
  },
  tier2: {
    budget: { stay: [900, 1700], food: [400, 750], local: [300, 600], activities: [150, 400] },
    mid: { stay: [2400, 4400], food: [850, 1500], local: [650, 1200], activities: [500, 1100] },
    premium: { stay: [6500, 12500], food: [1800, 3400], local: [1600, 3000], activities: [1400, 3200] },
  },
  tier3: {
    budget: { stay: [700, 1300], food: [320, 600], local: [250, 500], activities: [100, 300] },
    mid: { stay: [1800, 3200], food: [650, 1150], local: [550, 1000], activities: [350, 850] },
    premium: { stay: [4500, 8500], food: [1300, 2400], local: [1300, 2400], activities: [1000, 2200] },
  },
  rural: {
    budget: { stay: [600, 1100], food: [280, 520], local: [300, 650], activities: [150, 400] },
    mid: { stay: [1600, 2900], food: [550, 950], local: [700, 1400], activities: [450, 1000] },
    premium: { stay: [4200, 8000], food: [1100, 2000], local: [1500, 2800], activities: [1200, 2600] },
  },
};

const SEASON_MULTIPLIER: Record<SeasonType, number> = {
  peak: 1.25,
  festival_surge: 1.45,
  shoulder: 1.0,
  off: 0.82,
  monsoon: 0.85,
};

export async function seedCostRateTables(): Promise<number> {
  const existing = await CostRateTableModel.countDocuments();
  if (existing >= 60) return existing;

  const tiers: CityTier[] = ["metro", "tier2", "tier3", "rural"];
  const seasons: SeasonType[] = ["peak", "shoulder", "off", "festival_surge", "monsoon"];
  const styles: TravelStyle[] = ["budget", "mid", "premium"];
  const now = new Date();

  const docs = [];
  for (const cityTier of tiers) {
    for (const season of seasons) {
      for (const travelStyle of styles) {
        const base = BASE_BY_TIER_STYLE[cityTier][travelStyle];
        const mult = SEASON_MULTIPLIER[season];
        const scale = (pair: [number, number]) => ({
          low: Math.round((pair[0] * mult) / 10) * 10,
          high: Math.round((pair[1] * mult) / 10) * 10,
        });
        docs.push({
          cityTier,
          season,
          travelStyle,
          stayPerNightInr: scale(base.stay),
          foodPerDayInr: scale(base.food),
          localTransportPerDayInr: scale(base.local),
          activitiesGuidesPerDayInr: scale(base.activities),
          unverifiedEntryFallbackInr: { low: 0, high: travelStyle === "premium" ? 500 : 200 },
          intercityRates: {
            trainSleeperPerKm: 0.75,
            train3ACPerKm: 1.85,
            train2ACPerKm: 2.75,
            stateBusPerKm: 1.25,
            privateBusPerKm: 2.1,
            cabPerKm: 15,
            selfDriveFuelPerKm: 8.5,
            tollPer100Km: 160,
            flightBaseInr: Math.round(2800 * mult),
            flightPerKmInr: 4.2,
          },
          groupSharingRules: {
            maxAdultsPerRoom: 2,
            maxPaxPerCab: 4,
            childStayFactor: 0.5,
            childFoodFactor: 0.6,
            seniorDiscountFactor: 0.9,
          },
          source: "BharatYatra Baseline India Rate Matrix (IRCTC/State RTC/Market Survey)",
          lastUpdated: now,
        });
      }
    }
  }

  for (const doc of docs) {
    await CostRateTableModel.updateOne(
      {
        cityTier: doc.cityTier,
        season: doc.season,
        travelStyle: doc.travelStyle,
      },
      { $setOnInsert: doc },
      { upsert: true },
    );
  }
  return CostRateTableModel.countDocuments();
}

function roundInr(n: number): number {
  return Math.max(0, Math.round(n));
}

function addRanges(a: InrRange, b: InrRange): InrRange {
  return { low: roundInr(a.low + b.low), high: roundInr(a.high + b.high) };
}

function computeIntercityRange(
  rate: Pick<ICostRateTable, "intercityRates" | "groupSharingRules">,
  mode: IntercityMode,
  distanceKm: number,
  adults: number,
  children: number,
  seniors: number,
): { range: InrRange; note: string } {
  if (distanceKm <= 0) {
    return { range: { low: 0, high: 0 }, note: "Local trip (no intercity leg)" };
  }
  const roundTripKm = distanceKm * 2;
  const totalPax = adults + children + seniors;
  const effectiveRailPax =
    adults + children * 0.5 + seniors * rate.groupSharingRules.seniorDiscountFactor;
  const cabsNeeded = Math.max(1, Math.ceil(totalPax / rate.groupSharingRules.maxPaxPerCab));
  const tolls = (roundTripKm / 100) * rate.intercityRates.tollPer100Km * cabsNeeded;

  switch (mode) {
    case "train_sleeper": {
      const base = roundTripKm * rate.intercityRates.trainSleeperPerKm * effectiveRailPax;
      return {
        range: { low: roundInr(base * 0.9), high: roundInr(base * 1.15) },
        note: `Sleeper rail (${roundTripKm} km round-trip for ${totalPax} pax)`,
      };
    }
    case "train_3ac": {
      const base = roundTripKm * rate.intercityRates.train3ACPerKm * effectiveRailPax;
      return {
        range: { low: roundInr(base * 0.9), high: roundInr(base * 1.2) },
        note: `3AC rail (${roundTripKm} km round-trip for ${totalPax} pax)`,
      };
    }
    case "train_2ac": {
      const base = roundTripKm * rate.intercityRates.train2ACPerKm * effectiveRailPax;
      return {
        range: { low: roundInr(base * 0.9), high: roundInr(base * 1.2) },
        note: `2AC rail (${roundTripKm} km round-trip for ${totalPax} pax)`,
      };
    }
    case "bus_state": {
      const base = roundTripKm * rate.intercityRates.stateBusPerKm * totalPax;
      return {
        range: { low: roundInr(base * 0.9), high: roundInr(base * 1.15) },
        note: `State RTC bus (${roundTripKm} km round-trip)`,
      };
    }
    case "bus_private": {
      const base = roundTripKm * rate.intercityRates.privateBusPerKm * totalPax;
      return {
        range: { low: roundInr(base * 0.85), high: roundInr(base * 1.3) },
        note: `Private AC bus (${roundTripKm} km round-trip)`,
      };
    }
    case "cab": {
      const base = roundTripKm * rate.intercityRates.cabPerKm * cabsNeeded + tolls;
      return {
        range: { low: roundInr(base * 0.92), high: roundInr(base * 1.18) },
        note: `${cabsNeeded} shared cab(s) (${roundTripKm} km + tolls)`,
      };
    }
    case "self_drive": {
      const base = roundTripKm * rate.intercityRates.selfDriveFuelPerKm * cabsNeeded + tolls;
      return {
        range: { low: roundInr(base * 0.9), high: roundInr(base * 1.15) },
        note: `Self-drive fuel + tolls (${roundTripKm} km)`,
      };
    }
    case "flight_indicative": {
      const oneWay = rate.intercityRates.flightBaseInr + distanceKm * rate.intercityRates.flightPerKmInr;
      const base = oneWay * 2 * totalPax;
      return {
        range: { low: roundInr(base * 0.8), high: roundInr(base * 1.45) },
        note: `Indicative round-trip flights for ${totalPax} pax (confirm live fares)`,
      };
    }
  }
}

export interface EstimateCostParams {
  cityTier: CityTier;
  season: SeasonType;
  travelStyle: TravelStyle;
  days: number;
  adults: number;
  children: number;
  seniors: number;
  intercityMode: IntercityMode;
  intercityDistanceKm: number;
  placeIds?: string[];
  includeGuides?: boolean;
  originCity?: string;
  destinationLabel?: string;
}

export async function estimateTripCost(
  params: EstimateCostParams,
): Promise<CostBreakdownOutput> {
  const rate = await CostRateTableModel.findOne({
    cityTier: params.cityTier,
    season: params.season,
    travelStyle: params.travelStyle,
  }).lean();

  if (!rate) {
    throw new AppError(
      404,
      "RATE_TABLE_MISSING",
      `No rate table found for ${params.cityTier}/${params.season}/${params.travelStyle}`,
    );
  }

  const totalPax = params.adults + params.children + params.seniors;
  const nights = params.days < 1 ? 0 : Math.max(1, Math.ceil(params.days) - 1);
  const activeDays = Math.max(0.5, params.days);

  const roomsNeeded = Math.max(
    1,
    Math.ceil(
      (params.adults + params.seniors + params.children * rate.groupSharingRules.childStayFactor) /
        rate.groupSharingRules.maxAdultsPerRoom,
    ),
  );
  const cabsNeeded = Math.max(
    1,
    Math.ceil(totalPax / rate.groupSharingRules.maxPaxPerCab),
  );

  const stay: InrRange = {
    low: roundInr(nights * roomsNeeded * rate.stayPerNightInr.low),
    high: roundInr(nights * roomsNeeded * rate.stayPerNightInr.high),
  };

  const effectiveFoodPax =
    params.adults +
    params.seniors +
    params.children * rate.groupSharingRules.childFoodFactor;
  const food: InrRange = {
    low: roundInr(activeDays * effectiveFoodPax * rate.foodPerDayInr.low),
    high: roundInr(activeDays * effectiveFoodPax * rate.foodPerDayInr.high),
  };

  const intercity = computeIntercityRange(
    rate,
    params.intercityMode,
    params.intercityDistanceKm,
    params.adults,
    params.children,
    params.seniors,
  );

  const localTransport: InrRange = {
    low: roundInr(activeDays * cabsNeeded * rate.localTransportPerDayInr.low),
    high: roundInr(activeDays * cabsNeeded * rate.localTransportPerDayInr.high),
  };

  // Entry fees from DB places
  let entryLow = 0;
  let entryHigh = 0;
  let verifiedFeeCount = 0;
  let unverifiedFeeCount = 0;

  if (params.placeIds && params.placeIds.length > 0) {
    const places = await PlaceModel.find({ _id: { $in: params.placeIds } })
      .select("name keyNotes.entryFees verificationTier")
      .lean();

    for (const p of places) {
      const fees = p.keyNotes?.entryFees;
      if (fees && !fees.isUnverified && fees.indianAdultInr !== null) {
        verifiedFeeCount += 1;
        const adultFee = fees.indianAdultInr;
        const childFee = fees.indianChildInr ?? Math.round(adultFee * 0.5);
        const camFee = fees.cameraFeeInr ?? 0;
        const sum =
          (params.adults + params.seniors) * adultFee +
          params.children * childFee +
          camFee;
        entryLow += sum;
        entryHigh += sum;
      } else {
        unverifiedFeeCount += 1;
        entryLow += rate.unverifiedEntryFallbackInr.low * totalPax;
        entryHigh += rate.unverifiedEntryFallbackInr.high * totalPax;
      }
    }
  }

  const entryFees: InrRange = {
    low: roundInr(entryLow),
    high: roundInr(entryHigh),
  };

  const activitiesGuides: InrRange = params.includeGuides
    ? {
        low: roundInr(activeDays * rate.activitiesGuidesPerDayInr.low),
        high: roundInr(activeDays * rate.activitiesGuidesPerDayInr.high),
      }
    : { low: 0, high: 0 };

  const subtotal = [
    stay,
    food,
    intercity.range,
    localTransport,
    entryFees,
    activitiesGuides,
  ].reduce(addRanges, { low: 0, high: 0 });

  const buffer10Pct: InrRange = {
    low: roundInr(subtotal.low * 0.1),
    high: roundInr(subtotal.high * 0.1),
  };

  const totalGroup = addRanges(subtotal, buffer10Pct);
  const perPerson: InrRange = {
    low: roundInr(totalGroup.low / totalPax),
    high: roundInr(totalGroup.high / totalPax),
  };
  const perDayGroup: InrRange = {
    low: roundInr(totalGroup.low / activeDays),
    high: roundInr(totalGroup.high / activeDays),
  };

  const totalPlaces = verifiedFeeCount + unverifiedFeeCount;
  const verifiedRatio = totalPlaces > 0 ? verifiedFeeCount / totalPlaces : 0.6;
  let confidence: "high" | "medium" | "low" = "medium";
  if (
    verifiedRatio >= 0.8 &&
    params.intercityMode !== "flight_indicative"
  ) {
    confidence = "high";
  } else if (
    (totalPlaces > 0 && verifiedRatio < 0.4) ||
    params.intercityMode === "flight_indicative"
  ) {
    confidence = "low";
  }

  const assumptions: string[] = [
    `${params.cityTier.toUpperCase()} city tier · ${params.season.replace(/_/g, " ")} season · ${params.travelStyle} style`,
    `${totalPax} traveler(s) sharing ${roomsNeeded} room(s) for ${nights} night(s) and ${cabsNeeded} local cab/transit unit(s)`,
    intercity.note,
    `Includes 10% contingency buffer on all categories`,
    `Rate source: ${rate.source} (updated ${new Date(rate.lastUpdated).toISOString().slice(0, 10)})`,
  ];
  if (unverifiedFeeCount > 0) {
    assumptions.push(
      `${unverifiedFeeCount} stop(s) have unverified entry fees; conservative INR range applied`,
    );
  }

  const destQuery = encodeURIComponent(params.destinationLabel ?? "India");
  return {
    currency: "INR",
    stay,
    food,
    intercityTransport: intercity.range,
    localTransport,
    entryFees,
    activitiesGuides,
    buffer10Pct,
    totalGroup,
    perPerson,
    perDayGroup,
    confidence,
    assumptions,
    bookingDeepLinks: {
      trainsUrl: "https://www.irctc.co.in/nget/train-search",
      busesUrl: "https://www.redbus.in/",
      flightsUrl: `https://www.google.com/travel/flights?q=Flights+to+${destQuery}`,
      staysUrl: `https://www.booking.com/searchresults.html?ss=${destQuery}`,
    },
  };
}

export async function optimizeForBudget(
  params: EstimateCostParams & { targetBudgetInr: number },
) {
  const initial = await estimateTripCost(params);
  if (initial.totalGroup.high <= params.targetBudgetInr) {
    return {
      fitsBudget: true,
      changesApplied: [] as string[],
      optimizedParams: params,
      estimate: initial,
    };
  }

  const candidate = { ...params };
  const changesApplied: string[] = [];

  if (candidate.includeGuides) {
    candidate.includeGuides = false;
    changesApplied.push("Removed optional paid guides/activities");
  }

  const styleOrder: TravelStyle[] = ["premium", "mid", "budget"];
  while (styleOrder.indexOf(candidate.travelStyle) < 2) {
    const nextStyle = styleOrder[styleOrder.indexOf(candidate.travelStyle) + 1];
    candidate.travelStyle = nextStyle;
    changesApplied.push(`Switched travel style to ${nextStyle}`);
    const est = await estimateTripCost(candidate);
    if (est.totalGroup.high <= params.targetBudgetInr) {
      return { fitsBudget: true, changesApplied, optimizedParams: candidate, estimate: est };
    }
  }

  const modeDowngrades: IntercityMode[] = [
    "flight_indicative",
    "cab",
    "train_2ac",
    "train_3ac",
    "bus_private",
    "bus_state",
    "train_sleeper",
  ];
  const curIdx = modeDowngrades.indexOf(candidate.intercityMode);
  if (curIdx >= 0 && curIdx < modeDowngrades.length - 1) {
    for (let i = curIdx + 1; i < modeDowngrades.length; i++) {
      candidate.intercityMode = modeDowngrades[i];
      changesApplied.push(`Switched intercity transport to ${candidate.intercityMode}`);
      const est = await estimateTripCost(candidate);
      if (est.totalGroup.high <= params.targetBudgetInr) {
        return { fitsBudget: true, changesApplied, optimizedParams: candidate, estimate: est };
      }
    }
  }

  if (candidate.season === "peak" || candidate.season === "festival_surge") {
    candidate.season = "shoulder";
    changesApplied.push("Shifted travel window from peak/festival to shoulder season");
  }

  const finalEst = await estimateTripCost(candidate);
  return {
    fitsBudget: finalEst.totalGroup.low <= params.targetBudgetInr,
    changesApplied,
    optimizedParams: candidate,
    estimate: finalEst,
  };
}
