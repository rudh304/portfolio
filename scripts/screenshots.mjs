// Captures the four live sites into public/work/<id>.png (1440×900).
// Uses playwright-core with an already-installed Chromium. Usage: node scripts/screenshots.mjs

import { chromium } from "playwright-core";

const SITES = {
  "under-the-light": "https://under-the-light.vercel.app",
  "bi-order": "https://bi-order.vercel.app",
  "rasin-night": "https://rasin-night.vercel.app",
  bosla: "https://bosla-nu.vercel.app",
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar-SA" });
for (const [id, url] of Object.entries(SITES)) {
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `public/work/${id}.png` });
    console.log("✓", id);
  } catch (e) {
    console.log("✗", id, e.message.split("\n")[0]);
  }
}
await browser.close();
