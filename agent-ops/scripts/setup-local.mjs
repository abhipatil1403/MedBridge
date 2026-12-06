import { readFile, writeFile, access } from "node:fs/promises";
import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
const target = new URL("../.env", import.meta.url);
try {
  await access(target);
  console.log("agent-ops/.env already exists; no values changed.");
  process.exit(0);
} catch {}
const portal = parseEnv(
  await readFile(new URL("../../.env.local", import.meta.url), "utf8"),
);
const values = {
  PORT: "4100",
  HOST: "0.0.0.0",
  NODE_ENV: "development",
  AGENTOPS_APP_URL: "http://localhost:4100",
  MEDBRIDGE_PORTAL_URL:
    portal.NEXT_PUBLIC_APP_URL || "https://medbridge-five-eta.vercel.app",
  SUPABASE_URL: portal.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_ANON_KEY: portal.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: portal.SUPABASE_SERVICE_ROLE_KEY,
  AGENTOPS_SESSION_SECRET: randomBytes(32).toString("hex"),
  GROQ_API_KEY: portal.GROQ_API_KEY || "",
  AGENTOPS_MODEL: "openai/gpt-oss-120b",
  AGENTOPS_EMAIL_ENABLED: "false",
  AGENTOPS_POLL_SECONDS: "15",
  AGENTOPS_ALLOWED_SOURCE_HOSTS:
    "www.ebi.ac.uk,api.worldbank.org,clinicaltrials.gov",
};
for (const key of [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
])
  if (!values[key]) throw Error("Portal environment is missing " + key);
await writeFile(
  target,
  "# Local development only. Use HTTPS and NODE_ENV=production on your host.\n" +
    Object.entries(values)
      .map(([key, v]) => key + "=" + JSON.stringify(v))
      .join("\n") +
    "\n",
  { mode: 0o600 },
);
console.log(
  "Prepared ignored local configuration. No credentials printed; outreach sending disabled.",
);
