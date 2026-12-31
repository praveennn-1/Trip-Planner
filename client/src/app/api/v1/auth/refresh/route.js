import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function POST() {
  return NextResponse.json({ authenticated: false, accessToken: null, user: null }, { status: 401 });
}
