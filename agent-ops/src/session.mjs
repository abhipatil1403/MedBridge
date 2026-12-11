import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { authClient, value, runtimeEnv } from "./config.mjs";
const COOKIE = "medbridge_agent_session";
const key = (secret) => createHash("sha256").update(secret).digest();
export function sealSession(data, secret) {
  if (secret.length < 32)
    throw Error("AGENTOPS_SESSION_SECRET must contain at least 32 characters");
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(secret), iv);
  const enc = Buffer.concat([
    cipher.update(JSON.stringify(data), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}
export function openSession(token, secret) {
  try {
    if (secret.length < 32 || !token || token.length > 12000) return null;
    const buf = Buffer.from(token, "base64url"),
      dec = createDecipheriv("aes-256-gcm", key(secret), buf.subarray(0, 12));
    dec.setAuthTag(buf.subarray(12, 28));
    const data = JSON.parse(
      Buffer.concat([dec.update(buf.subarray(28)), dec.final()]).toString(),
    );
    return data.until > Date.now() ? data : null;
  } catch {
    return null;
  }
}
export function cookie(config, session) {
  return `${COOKIE}=${session ? sealSession(session, config.sessionSecret) : ""}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${session ? 28800 : 0}${config.production ? "; Secure" : ""}`;
}
export async function revokeSession(req, config, db) {
  const raw = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(COOKIE + "="))
      ?.slice(COOKIE.length + 1),
    session = openSession(raw, config.sessionSecret);
  if (session?.access) await db.auth.admin.signOut(session.access, "local");
}
export async function authenticate(req, config, db) {
  const raw = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(COOKIE + "="))
      ?.slice(COOKIE.length + 1),
    session = openSession(raw, config.sessionSecret);
  if (!session)
    throw Object.assign(
      Error("Sign in with an active MedBridge administrator account."),
      { status: 401 },
    );
  const client = authClient(config);
  let result = await client.auth.getUser(session.access);
  let renewed = null;
  if (result.error && session.refresh) {
    const r = await client.auth.refreshSession({
      refresh_token: session.refresh,
    });
    if (!r.error && r.data.session) {
      session.access = r.data.session.access_token;
      session.refresh = r.data.session.refresh_token;
      renewed = cookie(config, session);
      result = await client.auth.getUser(session.access);
    }
  }
  const user = result.data?.user;
  if (!user || result.error)
    throw Object.assign(Error("Your session expired. Sign in again."), {
      status: 401,
    });
  const actor = value(
    await db
      .from("user_profiles")
      .select("id,full_name,email,role,is_active")
      .eq("id", user.id)
      .maybeSingle(),
  );
  if (!actor?.is_active || actor.role !== "admin")
    throw Object.assign(Error("Administrator access required."), {
      status: 403,
    });
  const assurance = JSON.parse(
    Buffer.from(session.access.split(".")[1], "base64url").toString(),
  ).aal;
  if (
    assurance !== "aal2" &&
    (runtimeEnv(config).AGENTOPS_REQUIRE_MFA === "true" ||
      user.factors?.some((f) => f.status === "verified"))
  )
    throw Object.assign(
      Error("Two-step verification required. Sign in again."),
      { status: 401 },
    );
  return { actor, renewed };
}
