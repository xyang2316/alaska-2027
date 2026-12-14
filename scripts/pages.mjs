import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  readdirSync,
  mkdirSync,
  unlinkSync,
} from "node:fs";

// Keep the Pages entry at the repository root. Reuse the photos in public/.
const html = readFileSync("dist/index.html", "utf8");
mkdirSync("assets", { recursive: true });
const files = readdirSync("dist/assets");
for (const file of readdirSync("assets")) {
  if (/^index-[\w-]+\.(css|js)$/.test(file) && !files.includes(file))
    unlinkSync("assets/" + file);
}
for (const file of files) {
  copyFileSync("dist/assets/" + file, "assets/" + file);
}
writeFileSync(
  "index.html",
  html.replace("<head>", '<head><base href="/alaska-2027/public/">'),
);

import { createHash } from "node:crypto";
const resources = [
  "./",
  ...files.sort().map((file) => "assets/" + file),
  ...[
    "14869.jpg",
    "15196.jpg",
    "15313.jpg",
    "15515.jpg",
    "crew.png",
    "manifest.webmanifest",
    "icon-180.png",
    "icon-192.png",
    "icon-512.png",
  ].map((file) => "public/" + file),
];
const worker = readFileSync("scripts/offline.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const file of resources)
  hash.update(readFileSync(file === "./" ? "index.html" : file));
const version = hash.digest("hex").slice(0, 16);
writeFileSync(
  "sw.js",
  `const CACHE_NAME="alaska-2027-public-${version}";\nconst FILES=${JSON.stringify(resources)};\n` +
    worker,
);
