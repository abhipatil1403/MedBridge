import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { validTimezone } from "@/lib/geography";
import { languages } from "@/lib/languages";
import currencyRegions from "@/data/region-currencies.json";
export async function POST(req: NextRequest) {
  try {
    const actor = await getActor();
    if (!actor?.is_active)
      return NextResponse.json(
        { error: "Sign in to save preferences." },
        { status: 401 },
      );
    const b = await req.json();
    const update: Record<string, unknown> = {};
    if (b.timezone !== undefined) {
      if (!validTimezone(b.timezone)) throw Error("Choose a valid timezone.");
      update.timezone = b.timezone;
    }
    if (b.currency !== undefined) {
      if (!currencyRegions.currencies.some((c) => c.code === b.currency))
        throw Error("Choose an available currency.");
      update.preferred_currency = b.currency;
    }
    if (b.language !== undefined) {
      const language = languages.find((l) => l.code === b.language);
      if (!language) throw Error("Choose an available language.");
      update.preferred_language = language.code;
    }
    if (b.reviewed === true)
      update.region_preferences_reviewed_at = new Date().toISOString();
    if (!Object.keys(update).length)
      throw Error("Choose a preference to update.");
    const saved = await db
      .from("user_profiles")
      .update(update)
      .eq("id", actor.id);
    if (saved.error) throw Error("Preferences could not be saved. Try again.");
    return NextResponse.json(
      { saved: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not save preferences." },
      { status: 400 },
    );
  }
}
