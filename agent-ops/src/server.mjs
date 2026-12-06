import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { z } from "zod";
import {
  configuration,
  database,
  authClient,
  value,
  iso,
  errorCode,
  log,
} from "./config.mjs";
import {
  authenticate,
  cookie,
  revokeSession,
  sealSession,
  openSession,
} from "./session.mjs";
import { records, overview, mutate } from "./api.mjs";
import { hash, email, uuid } from "./policy.mjs";
const config = configuration(),
  db = database(config),
  root = fileURLToPath(new URL("../public/", import.meta.url));
if (config.sessionSecret.length < 32)
  throw Error(
    "Configure a random AGENTOPS_SESSION_SECRET of at least 32 characters",
  );
const headers = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cache-Control": "private, no-store",
};
function send(
  res,
  status,
  data,
  type = "application/json; charset=utf-8",
  extra = {},
) {
  res.writeHead(status, { ...headers, "Content-Type": type, ...extra });
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
async function body(req) {
  let raw = "",
    bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 65536)
      throw Object.assign(Error("Request too large"), { status: 413 });
    raw += chunk.toString("utf8");
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(Error("Send a JSON request"), { status: 400 });
  }
}
function checkOrigin(req) {
  if (req.headers.origin !== config.appUrl)
    throw Object.assign(Error("Request origin rejected"), { status: 403 });
  if (!req.headers["content-type"]?.startsWith("application/json"))
    throw Object.assign(Error("JSON requests required"), { status: 415 });
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
};
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, config.appUrl),
      p = url.pathname,
      method = req.method;
    if (method === "GET" && p === "/health") {
      const r = await db.from("agent_ops_settings").select("id").limit(1);
      send(res, r.error ? 503 : 200, {
        status: r.error ? "degraded" : "ok",
        service: "MedBridge Agent Operations",
        version: "1.0.0",
      });
      return;
    }
    if (p.startsWith("/unsubscribe/")) {
      const token = p.slice("/unsubscribe/".length);
      if (!/^[a-f0-9]{64}$/.test(token)) {
        send(res, 404, "Link unavailable", "text/plain");
        return;
      }
      if (method === "GET") {
        send(
          res,
          200,
          await readFile(path.join(root, "unsubscribe.html")),
          "text/html; charset=utf-8",
        );
        return;
      }
      if (method === "POST") {
        checkOrigin(req);
        value(
          await db
            .from("agent_ops_contacts")
            .update({ outreach_allowed: false, suppressed_at: iso() })
            .eq("unsubscribe_token", token),
        );
        send(res, 200, { saved: true });
        return;
      }
    }
    if (p === "/api/login" && method === "POST") {
      checkOrigin(req);
      const b = z
        .object({ email, password: z.string().min(1).max(160) })
        .parse(await body(req));
      const allowed = value(
        await db.rpc("mb_agent_reserve", {
          p_kind:
            "login:" +
            hash(req.socket.remoteAddress || "unknown").slice(0, 16) +
            ":" +
            Math.floor(Date.now() / 900000),
          p_units: 1,
          p_limit: 12,
        }),
      );
      if (!allowed) {
        send(res, 429, {
          error: "Too many sign-in attempts. Try again in 15 minutes.",
        });
        return;
      }
      const client = authClient(config),
        r = await client.auth.signInWithPassword(b);
      if (r.error || !r.data.session) {
        send(res, 401, { error: "Sign-in failed. Check your credentials." });
        return;
      }
      const actor = value(
        await db
          .from("user_profiles")
          .select("id,role,is_active")
          .eq("id", r.data.user.id)
          .maybeSingle(),
      );
      if (!actor?.is_active || actor.role !== "admin") {
        send(res, 403, { error: "Use an active administrator account." });
        return;
      }
      const factors = await client.auth.mfa.listFactors();
      const factor = factors.data?.totp?.find((f) => f.status === "verified");
      if (factor) {
        const token = sealSession(
          {
            access: r.data.session.access_token,
            refresh: r.data.session.refresh_token,
            factorId: factor.id,
            until: Date.now() + 300000,
          },
          config.sessionSecret,
        );
        send(res, 202, { mfa_required: true }, undefined, {
          "Set-Cookie": `medbridge_agent_mfa=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=300${config.production ? "; Secure" : ""}`,
        });
        return;
      }
      if (process.env.AGENTOPS_REQUIRE_MFA === "true") {
        send(res, 403, {
          error:
            "Set up an authenticator in MedBridge Account security before opening Agent Operations.",
        });
        return;
      }
      send(res, 200, { signed_in: true }, undefined, {
        "Set-Cookie": cookie(config, {
          access: r.data.session.access_token,
          refresh: r.data.session.refresh_token,
          until: Date.now() + 8 * 3600000,
        }),
      });
      return;
    }
    if (p === "/api/mfa" && method === "POST") {
      checkOrigin(req);
      const raw = req.headers.cookie
        ?.split(";")
        .map((x) => x.trim())
        .find((x) => x.startsWith("medbridge_agent_mfa="))
        ?.split("=")[1];
      const pending = openSession(raw, config.sessionSecret),
        b = await body(req);
      if (!pending || !/^\d{6}$/.test(b.code || ""))
        throw Object.assign(
          Error("Sign in again and enter a six-digit code."),
          { status: 401 },
        );
      const client = authClient(config);
      await client.auth.setSession({
        access_token: pending.access,
        refresh_token: pending.refresh,
      });
      const result = await client.auth.mfa.challengeAndVerify({
        factorId: pending.factorId,
        code: b.code,
      });
      if (result.error)
        throw Object.assign(
          Error("Verification failed. Check your authenticator code."),
          { status: 401 },
        );
      const current = await client.auth.getSession();
      if (!current.data.session) throw Error("Session unavailable");
      send(res, 200, { signed_in: true }, undefined, {
        "Set-Cookie": [
          cookie(config, {
            access: current.data.session.access_token,
            refresh: current.data.session.refresh_token,
            until: Date.now() + 8 * 3600000,
          }),
          `medbridge_agent_mfa=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${config.production ? "; Secure" : ""}`,
        ],
      });
      return;
    }
    if (p === "/api/logout" && method === "POST") {
      checkOrigin(req);
      await revokeSession(req, config, db).catch(() => {});
      send(res, 200, { signed_out: true }, undefined, {
        "Set-Cookie": cookie(config, null),
      });
      return;
    }
    if (p.startsWith("/api/")) {
      const { actor, renewed } = await authenticate(req, config, db);
      if (renewed) res.setHeader("Set-Cookie", renewed);
      if (method === "GET") {
        if (p === "/api/overview") {
          send(res, 200, await overview(db, config, actor));
          return;
        }
        if (p === "/api/records") {
          send(res, 200, await records(db, url));
          return;
        }
        if (p === "/api/action-recipient") {
          const id = uuid.parse(url.searchParams.get("id")),
            a = value(
              await db
                .from("agent_ops_actions")
                .select("kind,payload")
                .eq("id", id)
                .single(),
            );
          let recipient = null;
          if (a.kind === "email")
            recipient = value(
              await db
                .from("agent_ops_contacts")
                .select(
                  "name,organization,email,country,language,outreach_allowed,suppressed_at",
                )
                .eq("id", a.payload.contact_id)
                .maybeSingle(),
            );
          else if (a.kind === "portal_notification")
            recipient = value(
              await db
                .from("user_profiles")
                .select("full_name,email,role,country,timezone,is_active")
                .eq("id", a.payload.user_id)
                .maybeSingle(),
            );
          else if (a.kind === "case_reply") {
            const c = value(
              await db
                .from("cases")
                .select("patient_id,case_number")
                .eq("id", a.payload.case_id)
                .single(),
            );
            recipient = {
              ...value(
                await db
                  .from("user_profiles")
                  .select("full_name,country,timezone,preferred_language")
                  .eq("id", c.patient_id)
                  .single(),
              ),
              case_number: c.case_number,
            };
          }
          send(res, 200, { recipient });
          return;
        }
        if (p === "/api/job") {
          const id = uuid.parse(url.searchParams.get("id"));
          const job = value(
              await db.from("agent_ops_jobs").select("*").eq("id", id).single(),
            ),
            events = value(
              await db
                .from("agent_ops_events")
                .select("*")
                .eq("job_id", id)
                .order("created_at")
                .limit(500),
            );
          send(res, 200, { job, events });
          return;
        }
        if (p === "/api/users") {
          const q = (url.searchParams.get("q") || "")
            .replace(/[^a-zA-Z0-9@ ._-]/g, "")
            .slice(0, 80);
          if (q.length < 3) {
            send(res, 200, { users: [] });
            return;
          }
          const users = value(
            await db
              .from("user_profiles")
              .select("id,full_name,email,role")
              .eq("is_active", true)
              .or(`full_name.ilike.%${q}%,email.ilike.%${q}%`)
              .limit(20),
          );
          send(res, 200, { users });
          return;
        }
      }
      if (method === "POST") {
        checkOrigin(req);
        send(res, 200, await mutate(db, config, actor, p, await body(req)));
        return;
      }
      send(res, 404, { error: "Endpoint unavailable" });
      return;
    }
    if (method !== "GET") {
      send(res, 405, { error: "Method not allowed" });
      return;
    }
    const filename = p === "/" ? "/index.html" : p;
    if (
      !/^\/(?:index\.html|app\.js|app\.css|unsubscribe\.js|assets\/[a-z0-9.-]+)$/.test(
        filename,
      )
    ) {
      send(res, 404, "Page not found", "text/plain");
      return;
    }
    const content = await readFile(path.join(root, filename));
    send(
      res,
      200,
      content,
      mime[path.extname(filename)] || "application/octet-stream",
    );
  } catch (e) {
    const status = e.status || 400;
    log("request_failed", { code: errorCode(e), status });
    const validation = e instanceof z.ZodError;
    send(res, status, {
      error: validation
        ? "Check the form fields: " +
          e.issues
            .map((i) => i.path.join(".") + ": " + i.message)
            .join("; ")
            .slice(0, 500)
        : e.code === "DATABASE"
          ? "The data service could not complete this operation. Check the worker logs or migration status."
          : e.message || "Operation failed",
    });
  }
});
server.requestTimeout = 30000;
server.headersTimeout = 15000;
server.listen(config.port, config.host, () =>
  log("dashboard_started", { port: config.port }),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => server.close(() => process.exit(0)));
