import { NextResponse } from "next/server";
import { getStateDetailResponse } from "@/lib/staticDataset";

export const dynamic = "force-dynamic";

export async function GET(_req, { params }) {
  const { slug } = await params;
  const data = getStateDetailResponse(slug);
  if (!data) {
    return NextResponse.json({ error: { code: "STATE_NOT_FOUND", message: "State or UT not found" } }, { status: 404 });
  }
  return NextResponse.json(data);
}
