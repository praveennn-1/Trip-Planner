import { NextResponse } from "next/server";
import { loadStaticDataset } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { slug } = await params;
  const { placeBySlug } = loadStaticDataset();
  const place = placeBySlug.get(decodeURIComponent(slug));
  if (!place) {
    return NextResponse.json({ error: { code: "PLACE_NOT_FOUND", message: "Place not found" } }, { status: 404 });
  }
  const [lng, lat] = place.location.coordinates;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia/Kolkata&forecast_days=5`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) {
      return NextResponse.json({ forecast: null });
    }
    const data = await res.json();
    return NextResponse.json({ forecast: data, source: "open-meteo" });
  } catch {
    return NextResponse.json({ forecast: null });
  }
}
