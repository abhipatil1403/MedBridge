import { readFile } from "node:fs/promises";
import { configuration } from "../src/config.mjs";
import { createHttpHandler } from "../src/http-handler.mjs";

export default async function handler(req, res) {
  const config = configuration({ ...process.env, AGENTOPS_FREE_MODE: "true" });
  return createHttpHandler(config, {
    readAsset: filename => readFile(new URL("../public" + filename, import.meta.url)),
  })(req, res);
}
