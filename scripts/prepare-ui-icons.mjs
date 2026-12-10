// Regenerate small transparent runtime assets from the supplied PNG originals.
// No image service, network requests or generated artwork are involved.
import { readdir, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const source = fileURLToPath(new URL("../public/images/icons/", import.meta.url));
const output = path.join(source, "web");
await mkdir(output, { recursive: true });
const files = (await readdir(source)).filter(name => name.endsWith(".png"));
for (const file of files) {
  const input = await sharp(path.join(source, file)).trim({ threshold: 15 }).toBuffer();
  await sharp(input)
    .resize(128, 128, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 8, bottom: 8, left: 8, right: 8,
      background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ lossless: true })
    .toFile(path.join(output, file.replace(/\.png$/, ".webp")));
}
console.log(`Prepared ${files.length} transparent UI icons.`);
