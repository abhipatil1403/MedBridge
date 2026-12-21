import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/workflow";
import { sameOrigin, limitRequest } from "@/lib/request-security";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const actor = await requireRole(["driver", "local_partner"]);
    await limitRequest("dispatch:" + actor.id);
    const { action, task, email, vehicle, code } = await req.json();
    const allowed = actor.role === "driver"
      ? ["pickup", "verify", "en_route", "delayed", "completed"]
      : ["assign", "release"];
    if (!allowed.includes(action) || typeof task !== "string") throw Error();
    const { data, error } = await supabaseAdmin.rpc("mb_dispatch", {
      actor: actor.id,
      p: { action, task, email, vehicle, code: action === "pickup" ? String(randomInt(100000, 1000000)) : code },
    });
    if (error) throw Error();
    return NextResponse.json({ saved: data === true });
  } catch {
    return NextResponse.json({ error: "Check assignment, driver and vehicle eligibility." }, { status: 403 });
  }
}
