import { NextRequest, NextResponse } from "next/server";
import {
  countryFor,
  countryFromTimezone,
  validTimezone,
} from "@/lib/geography";
import { iso1A2Code } from "@rapideditor/country-coder";
function result(code: unknown, timezone: unknown, source: string) {
  const country = countryFor(code);
  return NextResponse.json(
    {
      country: country?.code || null,
      countryName: country?.name || null,
      dial: country?.dial || null,
      timezone: validTimezone(timezone) ? timezone : "UTC",
      source,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function GET(req: NextRequest) {
  const zone = req.nextUrl.searchParams.get("timezone");
  const country = req.headers.get("x-vercel-ip-country");
  return result(
    country || countryFromTimezone(zone || "")?.code,
    zone,
    country ? "network" : "device timezone",
  );
}
export async function POST(req: NextRequest) {
  try {
    const b = await req.json();
    if (
      typeof b.latitude !== "number" ||
      typeof b.longitude !== "number" ||
      !Number.isFinite(b.latitude) ||
      !Number.isFinite(b.longitude) ||
      Math.abs(b.latitude) > 90 ||
      Math.abs(b.longitude) > 180
    )
      throw Error("Location could not be read.");
    return result(
      iso1A2Code([b.longitude, b.latitude]),
      b.timezone,
      "device location",
    );
  } catch {
    return NextResponse.json(
      {
        error: "Location could not be detected. Choose your country manually.",
      },
      { status: 400 },
    );
  }
}
