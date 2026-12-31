import { NextResponse } from "next/server";
import { searchPlacesStatic } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const result = searchPlacesStatic({
    q: searchParams.get("q") || undefined,
    stateCode: searchParams.get("stateCode") || undefined,
    districtSlug: searchParams.get("districtSlug") || undefined,
    type: searchParams.get("type") || undefined,
    tier: searchParams.get("tier") || undefined,
    wave: searchParams.get("wave") || undefined,
    seasonMonth: searchParams.get("seasonMonth") || undefined,
    wheelchairAccessible: searchParams.get("wheelchairAccessible") || undefined,
    limit: searchParams.get("limit") || 24,
    page: searchParams.get("page") || 1,
  });
  return NextResponse.json(result);
}
