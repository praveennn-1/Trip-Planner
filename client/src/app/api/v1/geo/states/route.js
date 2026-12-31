import { NextResponse } from "next/server";
import { getStatesResponse } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const wave = searchParams.get("wave") ? Number(searchParams.get("wave")) : undefined;
  const kind = searchParams.get("kind") || undefined;
  return NextResponse.json(getStatesResponse({ wave, kind }));
}
