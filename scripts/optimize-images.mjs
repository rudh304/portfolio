// Converts every PNG/JPG in public/work/ to WebP (960 and 1920 wide) in public/work/webp/.
// Originals are kept untouched. Metadata is stripped (sharp drops EXIF by default).
// Usage: node scripts/optimize-images.mjs            (all images)
//        node scripts/optimize-images.mjs <name> …   (only these, e.g. jarir-08-employee-ui)

import { readdirSync, mkdirSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const SRC = "public/work";
const OUT = join(SRC, "webp");
const WIDTHS = [960, 1920];

mkdirSync(OUT, { recursive: true });

const only = process.argv.slice(2);

for (const file of readdirSync(SRC).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
  const { name } = parse(file);
  if (only.length && !only.includes(name)) continue;
  // The risk-register exports have wide white page margins: trim them.
  const base = () => (name.startsWith("rasin-risk") ? sharp(join(SRC, file)).trim({ threshold: 12 }) : sharp(join(SRC, file)));
  const { width } = await base().toBuffer({ resolveWithObject: true }).then((r) => r.info);
  for (const w of WIDTHS) {
    await base()
      .resize({ width: Math.min(w, width), withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(join(OUT, `${name}-${w}.webp`));
  }
  console.log("✓", name);
}
