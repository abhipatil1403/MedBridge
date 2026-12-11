import { NextResponse } from "next/server";
import { getAiActor } from "@/lib/ai-workspace";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { verifyGmail, gmailSettings } from "@/lib/gmail";
import { livekitService } from "@/lib/livekit";
export const maxDuration = 60;
export async function GET() {
  try {
    const a = await getAiActor();
    if (a.role !== "admin")
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 },
      );
    const snapshot = await db.rpc("mb_service_readiness");
    if (snapshot.error) throw Error("Readiness metrics unavailable.");
    const checks: Record<string, any> = {
      database: { status: "healthy" },
      reminders: {
        status:
          snapshot.data.overdueEmails > 0 ||
          snapshot.data.failedEmails > 0 ||
          snapshot.data.uncertainEmails > 0
            ? "needs_review"
            : "healthy",
        ...snapshot.data,
      },
      mfa: {
        status:
          process.env.MEDBRIDGE_REQUIRE_STAFF_MFA === "true"
            ? "required_for_staff"
            : "enrolled_accounts_protected_optional_for_other_staff",
      },
      whatsapp: {
        status:
          process.env.WHATSAPP_APP_SECRET &&
          process.env.WHATSAPP_VERIFY_TOKEN &&
          process.env.WHATSAPP_PHONE_NUMBER_ID
            ? "configured_not_delivery_verified"
            : "not_configured",
      },
      agents: {
        status:
          snapshot.data.lastAgentHeartbeat &&
          Date.now() - Date.parse(snapshot.data.lastAgentHeartbeat) < (process.env.AGENTOPS_RUNTIME === "scheduled" ? 40 * 60000 : 120000)
            ? (process.env.AGENTOPS_RUNTIME === "scheduled" ? "scheduled_worker_recent" : "worker_online")
            : "worker_offline",
        publicDashboard: !!process.env.AGENTOPS_DASHBOARD_URL,
      },
      backup: {
        status: "restore_drill_requires_evidence",
        note: "Run the encrypted database + Storage backup and isolated-staging restore; a successful database dump alone does not verify files.",
      },
    };
    await Promise.all([
      (async () => {
        if (!gmailSettings().configured) {
          checks.email = { status: "not_configured" };
          return;
        }
        try {
          await verifyGmail();
          checks.email = {
            status: "smtp_authentication_verified",
            inboxDelivery: "not_proven_by_authentication",
          };
        } catch {
          checks.email = { status: "connection_failed" };
        }
      })(),
      (async () => {
        if (
          !process.env.LIVEKIT_URL ||
          !process.env.LIVEKIT_API_KEY ||
          !process.env.LIVEKIT_API_SECRET
        ) {
          checks.video = { status: "not_configured" };
          return;
        }
        try {
          const rooms = livekitService();
          await rooms.listRooms([]);
          checks.video = {
            status: "control_connection_verified",
            mediaCall: "real_two_person_call_still_requires_acceptance_test",
          };
        } catch {
          checks.video = { status: "connection_failed" };
        }
      })(),
      (async () => {
        if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
          checks.payments = { status: "not_configured" };
          return;
        }
        try {
          const r = await fetch("https://api.razorpay.com/v1/orders?count=1", {
            headers: {
              authorization:
                "Basic " +
                Buffer.from(
                  process.env.RAZORPAY_KEY_ID +
                    ":" +
                    process.env.RAZORPAY_KEY_SECRET,
                ).toString("base64"),
            },
            signal: AbortSignal.timeout(10000),
          });
          checks.payments = {
            status: r.ok
              ? "gateway_authentication_verified"
              : "connection_failed",
            mode: process.env.RAZORPAY_KEY_ID.startsWith("rzp_test_")
              ? "test"
              : "live",
            internationalCards:
              "Requires merchant activation and issuer support; not established by this check",
          };
        } catch {
          checks.payments = { status: "connection_failed" };
        }
      })(),
      (async () => {
        if (!process.env.REPORT_SCANNER_URL) {
          checks.reportScanner = {
            status: "not_configured",
            strict: process.env.REPORT_SCANNER_REQUIRED === "true",
          };
          return;
        }
        try {
          const u = new URL(process.env.REPORT_SCANNER_URL);
          u.pathname = "/health";
          const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
          checks.reportScanner = {
            status: r.ok ? "engine_ready" : "unavailable",
            strict: process.env.REPORT_SCANNER_REQUIRED === "true",
          };
        } catch {
          checks.reportScanner = { status: "unavailable" };
        }
      })(),
    ]);
    return NextResponse.json(
      { checkedAt: new Date().toISOString(), checks },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: Number((e as any)?.status) || 503 },
    );
  }
}
