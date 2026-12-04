import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import {
  catalogueKind,
  type CatalogueKind,
  catalogueTables,
  catalogueName,
  validateCatalogueChanges,
} from "@/lib/catalogue-admin";
import { logAuditEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (actor.role !== "admin")
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  const kind = req.nextUrl.searchParams.get("kind");
  if (!catalogueKind(kind))
    return NextResponse.json({ error: "Choose a catalogue." }, { status: 400 });
  const [result, hospitals] = await Promise.all([
    db
      .from(catalogueTables[kind])
      .select("*")
      .order(
        kind === "doctors"
          ? "full_name"
          : kind === "prices"
            ? "treatment_name"
            : "name",
      )
      .limit(1000),
    db
      .from("hospitals")
      .select("id,name,city")
      .is("deleted_at", null)
      .order("name"),
  ]);
  if (result.error || hospitals.error)
    return NextResponse.json(
      { error: "Catalogue could not be loaded." },
      { status: 503 },
    );
  return NextResponse.json(
    { rows: result.data, hospitals: hospitals.data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: NextRequest) {
  const actor = await getActor();
  if (!actor?.is_active)
    return NextResponse.json({ error: "Sign in." }, { status: 401 });
  if (actor.role !== "admin")
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 },
    );
  try {
    const b = await req.json();
    if (!catalogueKind(b.kind)) throw Error("Choose a catalogue.");
    const kind = b.kind as CatalogueKind,
      table = catalogueTables[kind];
    if (!["create", "update", "visibility", "delete"].includes(b.action))
      throw Error("Choose an action.");
    let existing: any = null;
    if (b.action !== "create") {
      const r = await db.from(table).select("*").eq("id", b.id).maybeSingle();
      if (r.error || !r.data)
        return NextResponse.json(
          { error: "Record not found." },
          { status: 404 },
        );
      existing = r.data;
      if (existing.deleted_at)
        throw Error("This record has already been removed.");
      if (
        !Number.isInteger(b.version) ||
        existing.catalogue_version !== b.version
      )
        return NextResponse.json(
          { error: "This record changed. Reload before saving." },
          { status: 409 },
        );
    }
    let patch: Record<string, any> = {};
    if (b.action === "delete") {
      if (b.confirmName !== catalogueName(existing))
        throw Error("Type the record name to confirm deletion.");
      patch = { is_active: false, deleted_at: new Date().toISOString() };
    } else if (b.action === "visibility") {
      if (typeof b.isActive !== "boolean")
        throw Error("Choose a visibility setting.");
      patch.is_active = b.isActive;
    } else {
      if (
        !b.changes ||
        typeof b.changes !== "object" ||
        Array.isArray(b.changes)
      )
        throw Error("Enter record details.");
      patch = validateCatalogueChanges(kind, b.changes, b.action === "create");
      if (kind === "prices") {
        const merged = { ...existing, ...patch };
        if (
          !(merged.min_cost_usd > 0) ||
          merged.max_cost_usd < merged.min_cost_usd
        )
          throw Error(
            "Enter a positive price range with maximum at least the minimum.",
          );
      }
      if (b.action === "create") {
        patch.is_active = false;
        if (kind !== "prices")
          patch.slug =
            catalogueName(patch)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "") +
            "-" +
            crypto.randomUUID().slice(0, 8);
        if (kind === "hospitals" || kind === "doctors")
          Object.assign(patch, {
            source_url:
              patch.source_url || "https://medbridge-five-eta.vercel.app",
            source_tier: "Tier 1",
            verification: "Unverified (scraped)",
            compliance: "CLEAN",
          });
        if (kind === "prices")
          Object.assign(patch, {
            source_tier: "Tier 1",
            is_estimate: true,
            compliance: "CLEAN",
          });
      }
    }
    const merged = { ...existing, ...patch };
    const hospitalId =
      kind === "prices"
        ? merged.hospital_id
        : kind === "doctors"
          ? merged.primary_hospital_id
          : null;
    if (hospitalId) {
      const h = await db
        .from("hospitals")
        .select("id,name")
        .eq("id", hospitalId)
        .is("deleted_at", null)
        .maybeSingle();
      if (h.error || !h.data) throw Error("Choose an existing hospital.");
      if (kind === "doctors" && "primary_hospital_id" in patch)
        patch.hospital_affiliation_name = h.data.name;
    }
    const r =
      b.action === "create"
        ? await db.from(table).insert(patch).select("*").single()
        : await db
            .from(table)
            .update(patch)
            .eq("id", b.id)
            .eq("catalogue_version", b.version)
            .select("*")
            .maybeSingle();
    if (r.error)
      return NextResponse.json(
        {
          error:
            "The record could not be saved. Check its details and try again.",
        },
        { status: 400 },
      );
    if (!r.data)
      return NextResponse.json(
        { error: "This record changed. Reload before saving." },
        { status: 409 },
      );
    await logAuditEvent({
      actorId: actor.id,
      action: `catalogue_${b.action}`,
      entityType: table,
      entityId: r.data.id,
      metadata: { fields: Object.keys(patch), name: catalogueName(r.data) },
    });
    return NextResponse.json({ record: r.data });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Could not save changes." },
      { status: 400 },
    );
  }
}
