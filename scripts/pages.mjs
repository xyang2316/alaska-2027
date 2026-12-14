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
