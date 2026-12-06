import { createClient } from "@supabase/supabase-js";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile, rm, readdir } from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";
const key = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY || "", "hex");
if (key.length !== 32) throw Error("Set a 32-byte hex BACKUP_ENCRYPTION_KEY");
const root = path.resolve(process.env.BACKUP_DIRECTORY || "/backups");
const url = process.env.SUPABASE_URL,
  db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
function postgresEnv(raw) {
  const u = new URL(raw);
  return {
    ...process.env,
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: u.pathname.slice(1),
    PGSSLMODE: "verify-full",
  };
}
function command(bin, args, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { env, stdio: ["ignore", "ignore", "pipe"] });
    let diagnostic = "";
    p.stderr.on("data", (c) => {
      diagnostic += c.toString();
    });
    p.on("error", () =>
      reject(Error("PostgreSQL backup executable unavailable")),
    );
    p.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(
            Error(
              "PostgreSQL backup/restore failed; check database access and client version. Credentials are not logged.",
            ),
          ),
    );
  });
}
async function encryptBytes(bytes, file) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv),
    enc = Buffer.concat([cipher.update(bytes), cipher.final()]);
  await writeFile(file, Buffer.concat([iv, cipher.getAuthTag(), enc]), {
    mode: 0o600,
  });
  return createHash("sha256").update(bytes).digest("hex");
}
async function decrypt(file) {
  const b = await readFile(file),
    d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]);
}
async function backup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-"),
    dir = path.join(root, stamp);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const dump = path.join(dir, "database.dump.partial"),
    env = postgresEnv(process.env.BACKUP_DATABASE_URL);
  try {
    await command(
      "pg_dump",
      ["--format=custom", "--no-owner", "--no-acl", "--file", dump],
      env,
    );
    // Stream-encrypt the database: only this short-lived dump is plaintext, on the encrypted host volume.
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", key, iv);
    await pipeline(
      createReadStream(dump),
      cipher,
      createWriteStream(path.join(dir, "database.enc"), { mode: 0o600 }),
    );
    await writeFile(
      path.join(dir, "database.iv"),
      Buffer.concat([iv, cipher.getAuthTag()]),
      { mode: 0o600 },
    );
    const manifest = {
      version: 1,
      project: new URL(url).hostname,
      createdAt: new Date().toISOString(),
      database: "database.enc",
      files: [],
      consistency:
        "Live database snapshot followed by file copy. Quiesce writes for a coordinated point-in-time restore.",
    };
    const buckets = await db.storage.listBuckets();
    if (buckets.error) throw Error("Storage bucket listing failed");
    async function walk(bucket, prefix = "") {
      for (let offset = 0; ; offset += 100) {
        const r = await db.storage.from(bucket).list(prefix, {
          limit: 100,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
        if (r.error) throw Error("Storage listing failed");
        for (const f of r.data) {
          const remote = [prefix, f.name].filter(Boolean).join("/");
          if (!f.id) {
            await walk(bucket, remote);
            continue;
          }
          const read = await db.storage.from(bucket).download(remote);
          if (read.error || !read.data)
            throw Error("Storage object could not be backed up");
          const index = manifest.files.length,
            filename = `file-${index}.enc`,
            bytes = Buffer.from(await read.data.arrayBuffer()),
            sha256 = await encryptBytes(bytes, path.join(dir, filename));
          manifest.files.push({
            bucket,
            path: remote,
            filename,
            sha256,
            size: bytes.length,
            contentType: read.data.type,
          });
        }
        if (r.data.length < 100) break;
      }
    }
    for (const bucket of buckets.data) await walk(bucket.id);
    await encryptBytes(
      Buffer.from(JSON.stringify(manifest)),
      path.join(dir, "manifest.enc"),
    );
    await writeFile(path.join(dir, "COMPLETE"), stamp, { mode: 0o600 });
    console.log(
      JSON.stringify({
        event: "backup_complete",
        snapshot: stamp,
        files: manifest.files.length,
      }),
    );
    if (process.env.BACKUP_NOTIFY_URL && process.env.BACKUP_NOTIFY_TOKEN)
      await fetch(process.env.BACKUP_NOTIFY_URL, {
        method: "POST",
        headers: {
          authorization: "Bearer " + process.env.BACKUP_NOTIFY_TOKEN,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          snapshot: stamp,
          files: manifest.files.length,
          verified: false,
        }),
        signal: AbortSignal.timeout(10000),
      });
  } finally {
    await rm(dump, { force: true });
  }
}
async function verify(dir) {
  const m = JSON.parse(
    (await decrypt(path.join(dir, "manifest.enc"))).toString(),
  );
  for (const f of m.files) {
    const b = await decrypt(path.join(dir, f.filename));
    if (createHash("sha256").update(b).digest("hex") !== f.sha256)
      throw Error("Backup checksum mismatch");
  }
  const meta = await readFile(path.join(dir, "database.iv")),
    d = createDecipheriv("aes-256-gcm", key, meta.subarray(0, 12));
  d.setAuthTag(meta.subarray(12));
  try {
    await pipeline(
      createReadStream(path.join(dir, "database.enc")),
      d,
      createWriteStream(path.join(dir, "verify.dump"), { mode: 0o600 }),
    );
    await command(
      "pg_restore",
      ["--list", path.join(dir, "verify.dump")],
      process.env,
    );
  } finally {
    await rm(path.join(dir, "verify.dump"), { force: true });
  }
  console.log(
    JSON.stringify({
      event: "backup_integrity_verified",
      files: m.files.length,
      restoreDrill: false,
    }),
  );
  return m;
}
async function restore(dir) {
  if (process.env.RESTORE_CONFIRM !== "RESTORE TO ISOLATED STAGING")
    throw Error("Restore requires an explicit isolated-staging confirmation");
  const target = process.env.RESTORE_SUPABASE_URL;
  if (!target || new URL(target).hostname === new URL(url).hostname)
    throw Error("Restore target must be a separate staging project");
  const m = await verify(dir),
    dburl = new URL(process.env.RESTORE_DATABASE_URL);
  if (
    !dburl.hostname.includes(new URL(target).hostname.split(".")[0]) &&
    !dburl.username.includes(new URL(target).hostname.split(".")[0])
  )
    throw Error("Staging database URL must identify the staging project");
  const meta = await readFile(path.join(dir, "database.iv")),
    d = createDecipheriv("aes-256-gcm", key, meta.subarray(0, 12));
  d.setAuthTag(meta.subarray(12));
  const tmp = path.join(dir, "restore.dump");
  try {
    await pipeline(
      createReadStream(path.join(dir, "database.enc")),
      d,
      createWriteStream(tmp, { mode: 0o600 }),
    );
    await command(
      "pg_restore",
      [
        "--no-owner",
        "--no-acl",
        "--exit-on-error",
        "--data-only",
        "--dbname",
        dburl.pathname.slice(1),
        tmp,
      ],
      postgresEnv(process.env.RESTORE_DATABASE_URL),
    );
  } finally {
    await rm(tmp, { force: true });
  }
  const targetDb = createClient(target, process.env.RESTORE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  for (const f of m.files) {
    const b = await decrypt(path.join(dir, f.filename)),
      r = await targetDb.storage
        .from(f.bucket)
        .upload(f.path, b, { upsert: true, contentType: f.contentType });
    if (r.error) throw Error("Staging file restore failed");
    const check = await targetDb.storage.from(f.bucket).download(f.path);
    if (
      check.error ||
      createHash("sha256")
        .update(Buffer.from(await check.data.arrayBuffer()))
        .digest("hex") !== f.sha256
    )
      throw Error("Restored file verification failed");
  }
  console.log(
    JSON.stringify({
      event: "staging_restore_complete",
      files: m.files.length,
      requires: "Role-based application smoke tests before accepting the drill",
    }),
  );
}
const mode = process.argv[2] || "backup",
  dir = process.argv[3] ? path.resolve(process.argv[3]) : null;
if (mode === "verify") {
  if (!dir) throw Error("Choose a snapshot directory");
  await verify(dir);
} else if (mode === "restore") {
  if (!dir) throw Error("Choose a snapshot directory");
  await restore(dir);
} else if (mode === "worker") {
  for (;;) {
    try {
      await backup();
    } catch (e) {
      console.error(
        JSON.stringify({ event: "backup_failed", message: e.message }),
      );
    }
    await new Promise((r) => setTimeout(r, 24 * 60 * 60 * 1000));
  }
} else await backup();
