import { readFile, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import path from "node:path";

export function productionEnvironment(source, domain, image) {
  if (
    !/^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
      domain || "",
    ) ||
    /\.(?:localhost|local|internal|invalid)$/.test(domain)
  )
    throw Error(
      "Provide a public hostname such as agents.your-domain.com, without https:// or a path.",
    );
  if (!/^[a-f0-9]{40}$/.test(image || ""))
    throw Error(
      "Use the full 40-character Git SHA from a successfully published agent image.",
    );
  const env = parseEnv(source);
  for (const key of [
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
  ])
    if (!env[key]) throw Error("Source environment is missing " + key);
  return {
    NODE_ENV: "production",
    HOST: "0.0.0.0",
    PORT: "4100",
    AGENTOPS_DOMAIN: domain,
    AGENTOPS_APP_URL: "https://" + domain,
    AGENTOPS_IMAGE_TAG: image,
    MEDBRIDGE_PORTAL_URL:
      env.MEDBRIDGE_PORTAL_URL || "https://medbridge-five-eta.vercel.app",
    SUPABASE_URL: env.SUPABASE_URL,
    SUPABASE_ANON_KEY: env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
    AGENTOPS_SESSION_SECRET: randomBytes(32).toString("hex"),
    AGENTOPS_EMAIL_ENABLED: "false",
    ...Object.fromEntries(
      [
        "GROQ_API_KEY",
        "AGENTOPS_MODEL",
        "AGENTOPS_ALLOWED_SOURCE_HOSTS",
        "AGENTOPS_USER_AGENT",
        "AGENTOPS_POLL_SECONDS",
        "RAZORPAY_KEY_ID",
        "RAZORPAY_KEY_SECRET",
      ]
        .filter((k) => env[k])
        .map((k) => [k, env[k]]),
    ),
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const args = Object.fromEntries(
      process.argv.slice(2).map((arg) => {
        const i = arg.indexOf("=");
        if (!arg.startsWith("--") || i < 0)
          throw Error(
            "Use --domain=HOSTNAME --image=FULL_GIT_SHA [--source=.env] [--output=.env.production]",
          );
        return [arg.slice(2, i), arg.slice(i + 1)];
      }),
    );
    const input = args.source || ".env",
      output = args.output || ".env.production";
    const env = productionEnvironment(
      await readFile(input, "utf8"),
      args.domain,
      args.image,
    );
    const content =
      Object.entries(env)
        .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
        .join("\n") + "\n";
    const check = parseEnv(content);
    for (const [key, value] of Object.entries(env))
      if (check[key] !== value)
        throw Error("Environment value could not be serialized: " + key);
    await writeFile(output, content, { flag: "wx", mode: 0o600 });
    console.log(
      "Created the private production environment. Values are not printed. Existing files are never overwritten. Email delivery remains disabled.",
    );
  } catch (error) {
    console.error(
      error.code === "EEXIST"
        ? "The output file already exists; choose another private output path."
        : error.message,
    );
    process.exitCode = 1;
  }
}
