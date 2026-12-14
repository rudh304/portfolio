// Renders the first page of a PDF to WebP previews (960 and 1920 wide) next to it.
// Usage: node scripts/pdf-preview.mjs public/certificates/sdaia-ai-fundamentals.pdf
//   → public/certificates/sdaia-ai-fundamentals-960.webp, …-1920.webp

import { readFileSync } from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import sharp from "sharp";

const file = process.argv[2];
if (!file?.endsWith(".pdf")) {
  console.error("Usage: node scripts/pdf-preview.mjs <file.pdf>");
  process.exit(1);
}

const pdf = await getDocument({ data: new Uint8Array(readFileSync(file)), isEvalSupported: false }).promise;
const page = await pdf.getPage(1);
const base = page.getViewport({ scale: 1 });
const viewport = page.getViewport({ scale: 1920 / base.width }); // render once, large
const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
await page.render({ canvasContext: canvas.getContext("2d"), viewport, canvas }).promise;
const png = await canvas.encode("png");

const out = file.replace(/\.pdf$/, "");
for (const w of [960, 1920]) {
  const info = await sharp(png).resize({ width: w }).webp({ quality: 82 }).toFile(`${out}-${w}.webp`);
  console.log(`✓ ${out}-${w}.webp ${info.width}×${info.height}`);
}
