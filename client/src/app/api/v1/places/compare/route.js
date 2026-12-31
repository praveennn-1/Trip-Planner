import { NextResponse } from "next/server";
import { loadStaticDataset } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const slugs = (searchParams.get("slugs") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const { placeBySlug } = loadStaticDataset();
  const items = slugs
    .map((s) => placeBySlug.get(s))
    .filter(Boolean)
    .map(({ searchText: _st, ...rest }) => rest);
  return NextResponse.json({ count: items.length, items });
}
