import { NextResponse } from "next/server";
import { suggestPlacesStatic } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const limit = Number(searchParams.get("limit")) || 10;
  return NextResponse.json(suggestPlacesStatic(q, limit));
}
