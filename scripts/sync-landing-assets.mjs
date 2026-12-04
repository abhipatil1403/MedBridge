import { existsSync, mkdirSync, writeFileSync } from "node:fs";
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
