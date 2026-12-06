import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { validWebhook } from "@/lib/request-security";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("hub.verify_token") || "";
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (
    req.nextUrl.searchParams.get("hub.mode") !== "subscribe" ||
    !expected ||
    Buffer.byteLength(token) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  )
    return new NextResponse("Forbidden", { status: 403 });
  return new NextResponse(req.nextUrl.searchParams.get("hub.challenge") || "");
}
export async function POST(req: NextRequest) {
  if (!process.env.WHATSAPP_APP_SECRET || !process.env.WHATSAPP_PHONE_NUMBER_ID)
    return NextResponse.json(
      { error: "WhatsApp is not configured." },
      { status: 503 },
    );
  if (Number(req.headers.get("content-length")) > 256000)
    return new NextResponse(null, { status: 413 });
  const raw = await req.text();
  if (
    raw.length > 256000 ||
    !validWebhook(
      raw,
      req.headers.get("x-hub-signature-256"),
      process.env.WHATSAPP_APP_SECRET,
    )
  )
    return new NextResponse(null, { status: 401 });
  try {
    const body = JSON.parse(raw);
    if (body.object !== "whatsapp_business_account")
      throw Error("Invalid event");
    for (const entry of (body.entry || []).slice(0, 20))
      for (const change of (entry.changes || []).slice(0, 20)) {
        const value = change.value;
        if (
          value?.metadata?.phone_number_id !==
          process.env.WHATSAPP_PHONE_NUMBER_ID
        )
          continue;
        for (const message of (value.messages || []).slice(0, 50)) {
          if (
            message.type !== "text" ||
            !/^\d{7,15}$/.test(message.from || "") ||
            typeof message.text?.body !== "string" ||
            typeof message.id !== "string"
          )
            continue;
          const r = await db.rpc("mb_whatsapp_receive", {
            p_event: message.id.slice(0, 200),
            p_phone: "+" + message.from,
            p_text: message.text.body.slice(0, 6000),
          });
          if (r.error) throw Error("Webhook could not be saved");
        }
      }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Message processing failed." },
      { status: 503 },
    );
  }
}
