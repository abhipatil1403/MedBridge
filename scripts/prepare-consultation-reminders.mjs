/** Produces a private SQL file for the connected Supabase Vault; no secret is printed. */
import fs from "node:fs";
import crypto from "node:crypto";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
let secret = process.env.CONSULTATION_CRON_SECRET;
if (!secret) {
  secret = crypto.randomBytes(32).toString("hex");
  fs.appendFileSync(
    ".env.local",
    "\nCONSULTATION_CRON_SECRET=" + secret + "\n",
  );
}
const base = new URL(
  process.env.NEXT_PUBLIC_APP_URL || "https://medbridge-five-eta.vercel.app",
).origin;
if (!/^https:\/\//.test(base))
  throw Error("Use an HTTPS deployment URL for scheduled reminders.");
const sqlEscape = (s) => s.replaceAll("'", "''");
const sql = `do $$ declare item record; begin for item in select * from (values ('medbridge_consultation_worker_secret','${sqlEscape(secret)}'),('medbridge_consultation_worker_url','${sqlEscape(base + "/api/consultations/reminders")}')) as config(name,value) loop if exists(select 1 from vault.secrets where name=item.name) then perform vault.update_secret((select id from vault.secrets where name=item.name limit 1),item.value,item.name); else perform vault.create_secret(item.value,item.name); end if; end loop; end $$;`;
fs.mkdirSync(".tmp", { recursive: true });
fs.writeFileSync(".tmp/consultation-reminder-config.sql", sql);
console.log(
  "Prepared .tmp/consultation-reminder-config.sql. CONSULTATION_CRON_SECRET is stored only in ignored .env.local; copy it to Vercel.",
);
