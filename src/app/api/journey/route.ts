import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/workflow";
import { sameOrigin, limitRequest } from "@/lib/request-security";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const actor = await getActor();
    if (!actor?.is_active || !["patient","provider_owner"].includes(actor.role))
      return NextResponse.json({error:"Access denied."},{status:403});
    await limitRequest("journey:"+actor.id);
    const input = await req.json();
    const {error} = await supabaseAdmin.rpc("mb_journey_event",{p_actor:actor.id,p_data:input});
    if (error) return NextResponse.json({error:error.code==="P0001"?error.message:
      error.code==="23505"?"This booking has already been rated.":"Could not save. Check the fields and journey migration."},{status:400});
    return NextResponse.json({saved:true});
  } catch {
    return NextResponse.json({error:"Unable to save this update. Please retry."},{status:400});
  }
}
