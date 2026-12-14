import { StateUtModel } from "../models/StateUt.js";
import { DistrictModel } from "../models/District.js";
import { PlaceModel } from "../models/Place.js";

export async function getCoverageReport(stateCodeFilter?: string) {
  const stateMatch = stateCodeFilter
    ? { isActive: true, code: stateCodeFilter.toUpperCase() }
    : { isActive: true };

  const [states, districtAgg, placeAgg, districtPlaceAgg] = await Promise.all([
    StateUtModel.find(stateMatch)
      .select("code slug name kind curationWave region")
      .sort({ curationWave: 1, "name.en": 1 })
      .lean(),
    DistrictModel.aggregate<{ _id: string; totalDistricts: number }>([
      { $match: { status: "active" } },
      { $group: { _id: "$stateCode", totalDistricts: { $sum: 1 } } },
    ]),
    PlaceModel.aggregate<{
      _id: string;
      totalPlaces: number;
      tier1: number;
      tier2: number;
      tier3: number;
      unverifiedFees: number;
      unverifiedHours: number;
    }>([
      { $match: { verificationStatus: { $ne: "archived" } } },
      {
        $group: {
          _id: "$stateCode",
          totalPlaces: { $sum: 1 },
          tier1: {
            $sum: { $cond: [{ $eq: ["$verificationTier", "tier1_hero"] }, 1, 0] },
          },
          tier2: {
            $sum: { $cond: [{ $eq: ["$verificationTier", "tier2_standard"] }, 1, 0] },
          },
          tier3: {
            $sum: { $cond: [{ $eq: ["$verificationTier", "tier3_long_tail"] }, 1, 0] },
          },
          unverifiedFees: {
            $sum: { $cond: ["$keyNotes.entryFees.isUnverified", 1, 0] },
          },
          unverifiedHours: {
            $sum: { $cond: ["$keyNotes.openingHours.isUnverified", 1, 0] },
          },
        },
      },
    ]),
    PlaceModel.aggregate<{ _id: { stateCode: string; districtSlug: string }; count: number }>([
      { $match: { verificationStatus: { $ne: "archived" } } },
      {
        $group: {
          _id: { stateCode: "$stateCode", districtSlug: "$districtSlug" },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const distCountMap = new Map(districtAgg.map((d) => [d._id, d.totalDistricts]));
  const placeMap = new Map(placeAgg.map((p) => [p._id, p]));
  const coveredDistrictsByState = new Map<string, number>();
  for (const row of districtPlaceAgg) {
    coveredDistrictsByState.set(
      row._id.stateCode,
      (coveredDistrictsByState.get(row._id.stateCode) ?? 0) + 1,
    );
  }

  const byState = states.map((s) => {
    const p = placeMap.get(s.code);
    const totalDistricts = distCountMap.get(s.code) ?? 0;
    const districtsWithPlaces = coveredDistrictsByState.get(s.code) ?? 0;
    return {
      code: s.code,
      slug: s.slug,
      name: s.name.en,
      kind: s.kind,
      curationWave: s.curationWave,
      totalDistricts,
      districtsWithPlaces,
      totalPlaces: p?.totalPlaces ?? 0,
      tier1Hero: p?.tier1 ?? 0,
      tier2Standard: p?.tier2 ?? 0,
      tier3LongTail: p?.tier3 ?? 0,
      unverifiedFees: p?.unverifiedFees ?? 0,
      unverifiedHours: p?.unverifiedHours ?? 0,
    };
  });

  let districtBreakdown: Array<{
    stateCode: string;
    slug: string;
    name: string;
    cityTier: string;
    placeCount: number;
  }> = [];

  if (stateCodeFilter) {
    const districts = await DistrictModel.find({
      stateCode: stateCodeFilter.toUpperCase(),
      status: "active",
    })
      .select("stateCode slug name cityTier")
      .sort({ "name.en": 1 })
      .lean();
    const dCountMap = new Map(
      districtPlaceAgg
        .filter((r) => r._id.stateCode === stateCodeFilter.toUpperCase())
        .map((r) => [r._id.districtSlug, r.count]),
    );
    districtBreakdown = districts.map((d) => ({
      stateCode: d.stateCode,
      slug: d.slug,
      name: d.name.en,
      cityTier: d.cityTier,
      placeCount: dCountMap.get(d.slug) ?? 0,
    }));
  }

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      statesAndUtsCovered: byState.filter((s) => s.totalPlaces > 0).length,
      totalStatesAndUts: byState.length,
      totalDistricts: byState.reduce((a, b) => a + b.totalDistricts, 0),
      districtsWithPlaces: byState.reduce((a, b) => a + b.districtsWithPlaces, 0),
      totalPlaces: byState.reduce((a, b) => a + b.totalPlaces, 0),
      tier1Hero: byState.reduce((a, b) => a + b.tier1Hero, 0),
      tier2Standard: byState.reduce((a, b) => a + b.tier2Standard, 0),
      tier3LongTail: byState.reduce((a, b) => a + b.tier3LongTail, 0),
    },
    byState,
    districtBreakdown,
  };
}
