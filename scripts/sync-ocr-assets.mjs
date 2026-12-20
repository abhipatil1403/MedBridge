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
await copyFile(require.resolve("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),path.join(target,"eng.traineddata.gz"));
await copyFile(require.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs"),path.join(target,"pdf.worker.min.mjs"));
console.log("Prepared local report OCR runtime.");
