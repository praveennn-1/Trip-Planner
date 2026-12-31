import { NextResponse } from "next/server";
import { loadStaticDataset } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { slug } = await params;
  const { placeBySlug } = loadStaticDataset();
  const found = placeBySlug.get(decodeURIComponent(slug));
  if (!found) {
    return NextResponse.json({ error: { code: "PLACE_NOT_FOUND", message: "Place not found" } }, { status: 404 });
  }
  const { searchText: _st, ...place } = found;
  return NextResponse.json({ place });
}
