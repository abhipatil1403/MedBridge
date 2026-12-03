import { requireRole } from "@/lib/workflow";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { cookies } from "next/headers";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireRole(["admin"]);
    const body = await req.json();
    const { id, name, category, description } = body;

    if (!name || !category) {
      return NextResponse.json(
        { error: "name and category are required" },
        { status: 400 },
      );
    }

    const cookieStore = await cookies();
    const actorId = actor.id;

    const slug = slugify(name);

    if (id) {
      // Update existing
      const { data: updated, error } = await supabaseAdmin
        .from("specialties")
        .update({
          name,
          category,
          slug,
          description: description || null,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: "SPECIALTY_UPDATED",
        entityType: "specialties",
        entityId: id,
        metadata: { name, category, slug },
      });

      return NextResponse.json({ success: true, specialty: updated });
    } else {
      // Insert new
      const { data: inserted, error } = await supabaseAdmin
        .from("specialties")
        .insert({
          name,
          category,
          slug,
          description: description || null,
        })
        .select("*")
        .single();

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });

      await logAuditEvent({
        actorId,
        action: "SPECIALTY_CREATED",
        entityType: "specialties",
        entityId: inserted.id,
        metadata: { name, category, slug },
      });

      return NextResponse.json({ success: true, specialty: inserted });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
