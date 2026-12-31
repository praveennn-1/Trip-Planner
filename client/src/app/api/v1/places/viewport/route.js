import { NextResponse } from "next/server";
import { getViewportPlacesStatic } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const bbox = searchParams.get("bbox") || "";
  const result = getViewportPlacesStatic(bbox, {
    type: searchParams.get("type") || undefined,
    tier: searchParams.get("tier") || undefined,
  });
  if (!result) {
    return NextResponse.json(
      { error: { code: "INVALID_BBOX", message: "bbox must be minLng,minLat,maxLng,maxLat" } },
      { status: 400 },
    );
  }
  return NextResponse.json(result);
}
