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

const iconFiles = ["layout-dashboard", "bot", "agent-run", "check-circle2",
  "credit-card", "message-square", "heart-handshake", "globe2", "file-text",
  "send", "edit", "agent-sliders", "arrow-up-right", "panel-left-close", "clock"];
await mkdir(new URL("../public/assets/icons/", import.meta.url), { recursive: true });
for (const icon of iconFiles) {
  await copyFile(new URL(`../../public/images/icons/web/${icon}.webp`, import.meta.url),
    new URL(`../public/assets/icons/${icon}.webp`, import.meta.url));
}
console.log(`Copied ${iconFiles.length} supplied UI icons into the independent app.`);
