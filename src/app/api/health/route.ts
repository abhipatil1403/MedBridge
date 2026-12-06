import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  let dbStatus = "healthy";
  let hospitalCount = 0;
  let errorMessage: string | null = null;

  try {
    const { count, error } = await supabaseAdmin
      .from("hospitals")
      .select("id", { count: "exact", head: true });

    if (error) {
      dbStatus = "degraded";
      errorMessage = error.message;
    } else {
      hospitalCount = count || 0;
    }
  } catch (err: any) {
    dbStatus = "unreachable";
    errorMessage = err?.message || "Database connection error";
  }

  const latencyMs = Date.now() - startTime;

  return NextResponse.json(
    {
      status: dbStatus === "healthy" ? "ok" : "degraded",
      version: "2.0.0",
      revision: process.env.VERCEL_GIT_COMMIT_SHA || null,
      service: "MedBridge India Core API",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "production",
      uptime: process.uptime ? Math.floor(process.uptime()) : 0,
      services: {
        database: {
          status: dbStatus,
          latency_ms: latencyMs,
          hospitals_indexed: hospitalCount,
          error: dbStatus === "healthy" ? null : "Database check failed",
        },
        groq_ai: {
          status: process.env.GROQ_API_KEY ? "configured" : "missing_key",
          model: "llama-3.3-70b-versatile",
        },
        realtime_notifications: {
          status: "enabled_not_delivery_tested",
        },
        whatsapp_inbound_webhook: {
          status:
            process.env.WHATSAPP_APP_SECRET &&
            process.env.WHATSAPP_PHONE_NUMBER_ID
              ? "configured_not_delivery_tested"
              : "not_configured",
          endpoint: "/api/webhooks/whatsapp",
        },
      },
    },
    {
      status: dbStatus === "healthy" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
