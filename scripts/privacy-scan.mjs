// Privacy scan before publishing. Looks for classmates' data in everything that ships or is committed:
//   • 8-digit university numbers starting with 44
//   • the phrases «إعداد الطالبات» and «فريق العمل» (cover / version-control pages)
// in text files, file names, image metadata, and the text inside images (OCR, Arabic + English).
// Usage: node scripts/privacy-scan.mjs            (text + metadata + OCR)
//        node scripts/privacy-scan.mjs --no-ocr   (skip OCR, fast)

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import sharp from "sharp";

const ROOTS = ["src", "public", "scripts", "index.html", "README.md", "package.json", "vite.config.ts"];
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", "webp"]); // webp/ are copies of the scanned originals
const TEXT_EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".html", ".css", ".md", ".svg", ".txt"]);
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

const ID = /(?<!\d)44\d{6}(?!\d)/g;
const norm = (s) => s.replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/[ً-ْ]/g, "");
const PHRASES = ["اعداد الطالبات", "فريق العمل"];

function* walk(p) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) if (!SKIP_DIRS.has(e)) yield* walk(join(p, e));
  } else yield p;
}

const findings = [];
function check(where, text) {
  for (const m of text.matchAll(ID)) findings.push(`${where}: university-number pattern "${m[0]}"`);
  const n = norm(text);
  for (const ph of PHRASES) if (n.includes(ph)) findings.push(`${where}: phrase «${ph}»`);
}

const files = ROOTS.flatMap((r) => {
  try {
    return [...walk(r)];
  } catch {
    return [];
  }
});
// This script mentions the phrases on purpose.
const SELF = join("scripts", "privacy-scan.mjs");
// Raghd's own SDAIA certificate (and its previews) carries her full name on purpose: allowed, not scanned.
const EXCLUDED = [join("public", "certificates", "sdaia-ai-fundamentals"), join("public", "certificates", "beyond-ai-intro-data-science")];
const excluded = (f) => EXCLUDED.some((p) => f.startsWith(p));

let textCount = 0;
const images = [];
for (const f of files) {
  if (excluded(f)) continue;
  check(`file name ${f}`, f);
  const ext = extname(f).toLowerCase();
  if (TEXT_EXT.has(ext) && f !== SELF) {
    check(f, readFileSync(f, "utf8"));
    textCount++;
  } else if (IMAGE_EXT.has(ext)) images.push(f);
}

// Image metadata (EXIF, XMP, PNG text chunks)
for (const f of images) {
  const m = await sharp(f).metadata();
  const meta = [m.exif, m.xmp, m.iptc].filter(Boolean).map((b) => b.toString("latin1")).join(" ") + JSON.stringify(m.comments ?? []);
  check(`metadata ${f}`, meta);
}

// Text inside images
let ocrCount = 0;
if (!process.argv.includes("--no-ocr")) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(["ara", "eng"]);
  for (const f of images) {
    const buf = await sharp(f).resize({ width: 2400, withoutEnlargement: true }).grayscale().png().toBuffer();
    const { data } = await worker.recognize(buf);
    check(`OCR ${f}`, data.text.replace(/\s+/g, ""));
    check(`OCR ${f}`, data.text);
    ocrCount++;
    process.stdout.write(".");
  }
  await worker.terminate();
  console.log();
}

console.log(`Excluded (allowed): ${EXCLUDED.map((p) => p + "*").join(", ")}`);
console.log(`Scanned ${textCount} text files, ${images.length} images (metadata), ${ocrCount} images (OCR).`);
if (findings.length) {
  console.log(`\n✗ ${findings.length} finding(s):`);
  for (const x of [...new Set(findings)]) console.log("  - " + x);
  process.exit(1);
}
console.log("✓ No university numbers, «إعداد الطالبات», or «فريق العمل» found.");
