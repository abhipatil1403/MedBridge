import { createClient } from "@supabase/supabase-js";
export function configuration(env = process.env) {
  // Vercel deployments cannot silently opt into paid integrations.
  const freeMode = env.VERCEL === "1" || env.AGENTOPS_FREE_MODE === "true";
  const freeGroq = freeMode && env.AGENTOPS_FREE_GROQ === "true";
  const required = [
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ];
  for (const key of required) if (!env[key]) throw Error("Missing " + key);
  const url = new URL(env.SUPABASE_URL);
  if (url.protocol !== "https:") throw Error("Supabase requires HTTPS");
  const app = new URL(env.AGENTOPS_APP_URL || "http://localhost:4100");
  const portal = new URL(
    env.MEDBRIDGE_PORTAL_URL || "https://medbridge-five-eta.vercel.app",
  );
  if (env.NODE_ENV === "production" && app.protocol !== "https:")
    throw Error("Production dashboard requires HTTPS");
  return {
    credentials: Object.fromEntries(["GROQ_API_KEY","SMTP_USER","SMTP_APP_PASSWORD","SMTP_PORT","RAZORPAY_KEY_ID","RAZORPAY_KEY_SECRET","AGENTOPS_REQUIRE_MFA"].map(key=>[key,freeMode && key !== "AGENTOPS_REQUIRE_MFA" && !(freeGroq && key === "GROQ_API_KEY") ? "" : env[key] || ""])),
    freeMode,
    draftMode: freeMode ? freeGroq ? "model" : "template" : env.AGENTOPS_DRAFT_MODE || "model",
    supabaseUrl: url.origin,
    anon: env.SUPABASE_ANON_KEY,
    service: env.SUPABASE_SERVICE_ROLE_KEY,
    appUrl: app.origin,
    portalUrl: portal.origin,
    sessionSecret: env.AGENTOPS_SESSION_SECRET || "",
    production: env.NODE_ENV === "production",
    port: Number(env.PORT || 4100),
    host: env.HOST || "127.0.0.1",
    allowedHosts: (
      env.AGENTOPS_ALLOWED_SOURCE_HOSTS ||
      "www.ebi.ac.uk,api.worldbank.org,clinicaltrials.gov,overpass-api.de"
    )
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    userAgent: env.AGENTOPS_USER_AGENT || "MedBridgeResearch/1.0",
    emailEnabled: !freeMode && env.AGENTOPS_EMAIL_ENABLED === "true",
    reviewRenewal: true,
    model: freeMode ? "openai/gpt-oss-120b" : env.AGENTOPS_MODEL || "openai/gpt-oss-120b",
    pollSeconds: Math.max(
      5,
      Math.min(300, Number(env.AGENTOPS_POLL_SECONDS) || 15),
    ),
  };
}
// Explicit bindings prevent secrets leaking between concurrent edge requests.
// Legacy test fixtures without configuration retain their existing Node env.
export const runtimeEnv = config => config.credentials || process.env;
export function database(config) {
  return createClient(config.supabaseUrl, config.service, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (url, init = {}) =>
        fetch(url, {
          ...init,
          signal: AbortSignal.any([AbortSignal.timeout(20000), ...(init.signal ? [init.signal] : []), ...(config.signal ? [config.signal] : [])]),
        }),
    },
  });
}
export function authClient(config) {
  return createClient(config.supabaseUrl, config.anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export function value(result) {
  if (result.error) {
    const e = Error(
      result.error.code === "P0001"
        ? String(result.error.message).slice(0, 500)
        : "Database operation failed",
    );
    e.code = result.error.code || "DATABASE";
    throw e;
  }
  return result.data;
}
export const iso = () => new Date().toISOString();
export const errorCode = (e) =>
  String(e?.code || "OPERATION_FAILED")
    .replace(/[^A-Z0-9_-]/gi, "")
    .slice(0, 80) || "OPERATION_FAILED";
export function log(event, fields = {}) {
  console.log(JSON.stringify({ at: iso(), event, ...fields }));
}
