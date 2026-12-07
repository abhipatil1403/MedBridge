import { copyFile, mkdir } from "node:fs/promises";
await mkdir(new URL("../public/assets/", import.meta.url), { recursive: true });
await copyFile(
  new URL("../../src/app/fonts/dm-sans-latin-variable.woff2", import.meta.url),
  new URL("../public/assets/dm-sans.woff2", import.meta.url),
);
await copyFile(
  new URL("../../public/medbridge-logo.webp", import.meta.url),
  new URL("../public/assets/medbridge-logo.webp", import.meta.url),
);
await copyFile(
  new URL("../../public/licenses/fonts/dm-sans-OFL.txt", import.meta.url),
  new URL("../public/assets/dm-sans-OFL.txt", import.meta.url),
);
console.log(
  "Copied existing MedBridge font and branding into independent app.",
);

await copyFile(
  new URL("../../src/app/fonts/inter-latin-variable.woff2", import.meta.url),
  new URL("../public/assets/inter.woff2", import.meta.url),
);

await copyFile(
  new URL("../../public/licenses/fonts/inter-OFL.txt", import.meta.url),
  new URL("../public/assets/inter-OFL.txt", import.meta.url),
);
