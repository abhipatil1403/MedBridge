import https from "node:https";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { plainError } from "./policy.mjs";
export function publicIp(address) {
  try {
    const ip = ipaddr.process(address);
    return ip.range() === "unicast";
  } catch {
    return false;
  }
}
/** Resolve and pin a public IP per request; redirects are not followed. */
export async function sourceRequest(
  input,
  config,
  { headers = {}, maxBytes = 1500000 } = {},
) {
  const url = new URL(input);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !config.allowedHosts.includes(url.hostname.toLowerCase())
  )
    throw plainError("SOURCE_HOST", "Source host not allowed");
  const answers = await lookup(url.hostname, { all: true });
  if (!answers.length || answers.some((a) => !publicIp(a.address)))
    throw plainError("PRIVATE_NETWORK", "Private network destination rejected");
  const target = answers.find((a) => a.family === 4) || answers[0];
  return new Promise((resolve, reject) => {
    const request = https.request(
      url,
      {
        method: "GET",
        family: target.family,
        autoSelectFamily: false,
        headers: {
          "User-Agent": config.userAgent,
          Accept: "application/json,text/html,text/plain;q=0.8",
          "Accept-Encoding": "identity",
          ...headers,
        },
        lookup: (_host, opts, cb) =>
          opts?.all
            ? cb(null, [target])
            : cb(null, target.address, target.family),
        timeout: 20000,
        signal: config.signal,
      },
      (response) => {
        let size = 0;
        const chunks = [];
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > maxBytes) {
            response.destroy();
            reject(
              plainError(
                "SOURCE_TOO_LARGE",
                "Source response exceeds the size limit",
              ),
            );
          } else chunks.push(chunk);
        });
        response.on("end", () =>
          resolve({
            status: response.statusCode,
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
        response.on("error", reject);
      },
    );
    request.on("timeout", () =>
      request.destroy(plainError("SOURCE_TIMEOUT", "Source timed out")),
    );
    request.on("error", reject);
    request.end();
  });
}
export function retryAfter(value, now = Date.now()) {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0
    ? Math.min(86400, Math.max(60, seconds))
    : Math.min(86400, Math.max(60, (Date.parse(value) - now) / 1000 || 900));
}
