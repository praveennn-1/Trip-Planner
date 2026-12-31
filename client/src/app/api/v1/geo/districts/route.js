import { NextResponse } from "next/server";
import { loadStaticDataset } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export function GET(req) {
  const { searchParams } = new URL(req.url);
  const stateCode = searchParams.get("stateCode")?.toUpperCase() || "";
  const cityTier = searchParams.get("cityTier") || "";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const { districts } = loadStaticDataset();
  const items = districts
    .filter((d) => {
      if (stateCode && d.stateCode !== stateCode) return false;
      if (cityTier && d.cityTier !== cityTier) return false;
      if (q) {
        const hay = `${d.name?.en || ""} ${d.name?.ta || ""} ${d.name?.hi || ""} ${d.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .slice(0, 1000)
    .map(({ boundary: _boundary, ...rest }) => rest);

  return NextResponse.json({ count: items.length, items });
}
