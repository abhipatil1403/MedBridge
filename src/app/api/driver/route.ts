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
    const { action, task, email, vehicle, code, shift, amount, start, end, reference } = await req.json();
    const allowed = actor.role === "driver"
      ? ["accept", "cancel_shift", "receipt", "dispute", "pickup", "verify", "en_route", "delayed", "completed"]
      : ["offer", "cancel_shift", "report", "assign", "release"];
    if (!allowed.includes(action)) throw Error();
    if (!["offer","accept","cancel_shift"].includes(action) && typeof task !== "string") throw Error();
    const ist = (value: unknown) => {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw Error();
      return value + ":00+05:30";
    };
    if (action === "report" && typeof reference !== "string") throw Error();
    const { data, error } = await supabaseAdmin.rpc("mb_dispatch", {
      actor: actor.id,
      p: { action, task, email, vehicle, shift, amount, reference,
        ...(action === "offer" ? {start:ist(start),end:ist(end)} : {}),
        code: action === "pickup" ? String(randomInt(100000, 1000000)) : code },
    });
    if (error) throw Error();
    return NextResponse.json({ saved: data === true });
  } catch {
    return NextResponse.json({ error: "Check assignment, driver and vehicle eligibility." }, { status: 403 });
  }
}
