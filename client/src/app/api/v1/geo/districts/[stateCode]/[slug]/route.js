import { NextResponse } from "next/server";
import { getDistrictDetailResponse } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { stateCode, slug } = await params;
  const district = getDistrictDetailResponse(stateCode, slug);
  if (!district) {
    return NextResponse.json({ error: { code: "DISTRICT_NOT_FOUND", message: "District not found" } }, { status: 404 });
  }
  return NextResponse.json({ district });
}
