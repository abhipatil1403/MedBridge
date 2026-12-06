import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const cities = [
  "delhi",
  "gurgaon",
  "mumbai",
  "chennai",
  "bangalore",
  "hyderabad",
];
const procedures = [
  "knee-replacement",
  "hip-replacement",
  "cardiac-bypass",
  "cancer-treatment",
  "liver-transplant",
  "kidney-transplant",
  "spine-surgery",
  "ivf",
];
const expected = [
  ...cities.map((c) => `/images/destinations/${c}.webp`),
  ...procedures.map((p) => `/images/procedures/${p}.webp`),
];
const available = expected.filter((asset) =>
  existsSync(path.join(root, "public", asset)),
);
mkdirSync(path.join(root, "src/data"), { recursive: true });
writeFileSync(
  path.join(root, "src/data/landing-assets.json"),
  JSON.stringify(available, null, 2) + "\n",
);
console.log(
  `Landing artwork: ${available.length}/${expected.length} custom assets; remaining entries use illustrations.`,
);
const currencyCodes = JSON.parse(readFileSync(path.join(root,"src/data/region-currencies.json"),"utf8")).currencies.map(c=>c.code.toLowerCase());
const flagAssets = currencyCodes
  .map((code) => `/images/flags/${code}.webp`)
  .filter((asset) => existsSync(path.join(root, "public", asset)));
writeFileSync(
  path.join(root, "src/data/currency-flag-assets.json"),
  JSON.stringify(flagAssets, null, 2) + "\n",
);
console.log(
  `Currency flags: ${flagAssets.length}/${currencyCodes.length} supplied images.`,
);
const assistantAssets = {
  chatbotLogo: existsSync(path.join(root, "public/images/chatbot.webp")),
};
writeFileSync(
  path.join(root, "src/data/assistant-assets.json"),
  JSON.stringify(assistantAssets, null, 2) + "\n",
);
console.log(
  `Chatbot logo: ${assistantAssets.chatbotLogo ? "supplied image" : "waiting for public/images/chatbot.webp"}.`,
);

await import("./sync-ocr-assets.mjs");
