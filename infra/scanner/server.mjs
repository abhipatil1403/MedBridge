import http from "node:http";
import net from "node:net";
import { createHash, timingSafeEqual } from "node:crypto";
export function clamScan(
  bytes,
  host = process.env.CLAMAV_HOST || "clamav",
  port = 3310,
) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, host),
      chunks = [];
    socket.setTimeout(40000, () => socket.destroy(Error("Scanner timeout")));
    socket.on("error", reject);
    socket.on("data", (c) => chunks.push(c));
    socket.on("end", () => {
      const answer = Buffer.concat(chunks).toString();
      if (answer.includes("FOUND")) resolve("blocked");
      else if (answer.includes("OK")) resolve("clean");
      else reject(Error("Scanner not ready"));
    });
    socket.on("connect", () => {
      socket.write(Buffer.from("zINSTREAM\0"));
      for (let i = 0; i < bytes.length; i += 65536) {
        const part = bytes.subarray(i, i + 65536),
          size = Buffer.alloc(4);
        size.writeUInt32BE(part.length);
        socket.write(size);
        socket.write(part);
      }
      socket.write(Buffer.alloc(4));
    });
  });
}
if (process.env.SCANNER_TEST !== "true") {
  const secret = process.env.REPORT_SCANNER_TOKEN || "";
  if (secret.length < 32)
    throw Error("REPORT_SCANNER_TOKEN must have at least 32 characters");
  let active = 0;
  http
    .createServer(async (req, res) => {
      try {
        if (req.method === "GET" && req.url === "/health") {
          await clamScan(Buffer.from("health check"));
          res.writeHead(200);
          return res.end("ready");
        }
        const auth = req.headers.authorization || "",
          expected = "Bearer " + secret;
        if (
          req.method !== "POST" ||
          req.url !== "/scan" ||
          Buffer.byteLength(auth) !== Buffer.byteLength(expected) ||
          !timingSafeEqual(Buffer.from(auth), Buffer.from(expected))
        ) {
          res.writeHead(401);
          return res.end();
        }
        if (active >= 2) {
          res.writeHead(429);
          return res.end();
        }
        active++;
        let size = 0,
          chunks = [];
        try {
          for await (const c of req) {
            size += c.length;
            if (size > 20 * 1024 * 1024) throw Error("Too large");
            chunks.push(c);
          }
          const bytes = Buffer.concat(chunks),
            status = await clamScan(bytes);
          res.writeHead(200, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          });
          res.end(
            JSON.stringify({
              status,
              sha256: createHash("sha256").update(bytes).digest("hex"),
            }),
          );
        } finally {
          active--;
        }
      } catch {
        res.writeHead(503, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Scan unavailable" }));
      }
    })
    .listen(4200, "0.0.0.0");
}
