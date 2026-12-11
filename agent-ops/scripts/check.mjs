import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
const dirs = ["src", "scripts", "test", "public", "research", "api"];
let failed = false;
for (const dir of dirs) {
  for (const file of await readdir(
    new URL("../" + dir + "/", import.meta.url),
  )) {
    if (!/\.m?js$/.test(file)) continue;
    const r = spawnSync(process.execPath, ["--check", dir + "/" + file], {
      stdio: "inherit",
      cwd: new URL("../", import.meta.url),
    });
    if (r.status !== 0) failed = true;
  }
}
process.exitCode = failed ? 1 : 0;
