import { mkdir, copyFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url),
  target = path.join(process.cwd(), "public/ocr"),
  core = path.dirname(require.resolve("tesseract.js-core/package.json"));
await mkdir(target, { recursive: true });
for (const file of await readdir(core))
  if (file.endsWith(".wasm") || file.endsWith(".wasm.js"))
    await copyFile(path.join(core, file), path.join(target, file));
await copyFile(
  require.resolve("tesseract.js/dist/worker.min.js"),
  path.join(target, "worker.min.js"),
);
console.log("Prepared local report OCR runtime.");
