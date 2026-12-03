import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getActor, patientScope } from "@/lib/workflow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const publicTables = ["hospitals", "doctors", "cost_estimates"];
const roleTables: Record<string, string[]> = {
  patient: [
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "visa_letters",
    "case_messages",
    "case_documents",
    "logistics_tasks",
  ],
  coordinator: [
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "visa_letters",
    "case_messages",
    "case_documents",
    "logistics_tasks",
  ],
  provider_owner: [
    "cases",
    "quotes",
    "quote_requests",
    "teleconsultations",
    "visa_letters",
    "doctors",
  ],
  local_partner: ["logistics_tasks"],
  compliance_reviewer: [
    "compliance_reviews",
    "compliance_queue",
    "doctors",
    "hospitals",
    "partner_applications",
    "outcome_statistics",
  ],
  admin: ["notifications", "audit_logs", "partner_applications", "cases"],
};
export async function GET(req: NextRequest) {
  const requested = [
    ...new Set((req.nextUrl.searchParams.get("tables") || "").split(",")),
  ].slice(0, 12);
  let allowed = publicTables;
  if (requested.some((t) => !publicTables.includes(t))) {
    const actor = await getActor();
    if (actor)
      allowed = [
        ...allowed,
        ...(actor.role === "admin"
          ? Object.values(roleTables).flat()
          : roleTables[
              actor.role === "case_manager" ? "coordinator" : actor.role
            ] || []),
      ];
    else {
      try {
        await patientScope();
        allowed = [...allowed, ...roleTables.patient];
      } catch {
        return new Response("Unauthorized", { status: 401 });
      }
    }
  }
  const tables = [
    ...new Set(
      requested
        .filter((t) => allowed.includes(t))
        .map((t) => (t === "compliance_queue" ? "compliance_reviews" : t)),
    ),
  ];
  if (!tables.length)
    return new Response("No permitted tables", { status: 400 });
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (event: string, data: string) => {
        if (!closed)
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${data}\n\n`),
          );
      };
      const channel = supabaseAdmin.channel(
        `invalidate-${crypto.randomUUID()}`,
      );
      // No row payloads leave the server, including on partner connections.
      for (const table of tables)
        channel.on(
          "postgres_changes",
          { event: "*", schema: "public", table },
          () => send("invalidate", table),
        );
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") send("ready", "connected");
        else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status))
          send("unavailable", "retry");
      });
      const heartbeat = setInterval(() => send("ping", "alive"), 15000);
      const expiry = setTimeout(() => cleanup(), 55000);
      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(expiry);
        void supabaseAdmin.removeChannel(channel);
        req.signal.removeEventListener("abort", cleanup);
        controller.close();
      };
      req.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
