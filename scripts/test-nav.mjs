// Navigation test (Playwright, playwright-core with an already-installed Chromium). Usage: npm run test:nav
// Starts the dev server itself (or uses NAV_URL, e.g. a preview of the build; NAV_ONLY=390,1024 for some widths). At 390×664, 375×667, 430×750,
// 1024×768 and 1440×900, in Arabic and English:
//   • every dot (phones) or link (computers): the page starts moving within 100 ms, the section's title sits under
//     the top bar (±4 px) within 1.5 s and stays there, and aria-current marks that section
//   • the scrubber on the phones' line: sliding to a dot and lifting the finger goes there
//   • the active section at 30 scroll positions (including the middle of the long works and certificates sections)
//   • touch targets: every dot and every petal of Sana's menu is at least 44×44
//   • the petals are 28 px on phones and 32 px on computers
//   • nothing overlaps: the open petals cover no text and stay 12 px inside the screen, the strip's names stay inside
//     the strip
//   • links opened directly: #work, #certs, #brief-data-analyst, #work-taif-rose
//   • Back returns to the previous section
// Prints each failure and the count of passed and failed cases; exits with 1 if any failed.

import { chromium } from "playwright-core";

// NAV_ONLY=390,1024 runs only those widths.
const SIZES = [
  [390, 664],
  [375, 667],
  [430, 750],
  [1024, 768],
  [1440, 900],
].filter(([w]) => !process.env.NAV_ONLY || process.env.NAV_ONLY.split(",").includes(String(w)));
const LANGS = ["ar", "en"];
const SECTIONS = ["hero", "gold", "data", "work", "skills", "certs", "contact"];
const GAP = 12; // TITLE_GAP in src/lib/page.tsx
const TOL = 4;

let pass = 0;
const fails = [];
const check = (name, ok, detail = "") => {
  if (ok) pass++;
  else fails.push(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
};

// ── The server ─────────────────────────────────────────────────────────────────────────
let server = null;
let base = process.env.NAV_URL;
if (!base) {
  const { createServer } = await import("vite");
  server = await createServer({ logLevel: "error", server: { port: 5288 } });
  await server.listen();
  base = server.resolvedUrls.local[0];
}
base = base.replace(/\/$/, "");

// ── In the page ────────────────────────────────────────────────────────────────────────
/** Helpers installed in every page: the title of a section, the top bar's bottom, the current section in the nav. */
const HELPERS = () => {
  const docTop = (el) => {
    let y = 0;
    for (let n = el; n; n = n.offsetParent) y += n.offsetTop;
    return y;
  };
  const title = (id) => {
    const s = document.getElementById(id);
    return s.querySelector(".k") ?? s.querySelector("h2") ?? s;
  };
  window.__nav = {
    phone: () => innerWidth <= 760,
    bar: () => document.querySelector(".topbar").getBoundingClientRect().bottom,
    /** How far the title is from its place under the bar (0 = exact); the hero: the page's scroll. */
    off: (id) => (id === "hero" ? scrollY : docTop(title(id)) - scrollY - (window.__nav.bar() + 12)),
    /** The section the nav marks as current. */
    current: () => {
      const a = document.querySelector(window.__nav.phone() ? ".bn-line a[aria-current='true']" : ".topbar nav a[aria-current='true']");
      if (!a) return null;
      const h = a.getAttribute("href").slice(1);
      return h;
    },
    /** The rule, measured independently: the last section whose top is above 40% of the visible screen. */
    expected: () => {
      const vv = window.visualViewport;
      const line = (vv ? vv.offsetTop + vv.height : innerHeight) * 0.4;
      let cur = "hero";
      for (const el of document.querySelectorAll("[data-s]")) if (el.getBoundingClientRect().top <= line) cur = el.dataset.s;
      return cur;
    },
    frame: () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  };
};

/** Clicks an element in the page and watches 1.5 s: when the page starts moving, when the title is in place. */
async function clickAndWatch(page, selector, id) {
  return page.evaluate(
    async ({ selector, id, tol }) => {
      const N = window.__nav;
      const el = document.querySelector(selector);
      if (!el) return { missing: true };
      const y0 = scrollY;
      const already = Math.abs(N.off(id)) <= tol;
      const t0 = performance.now();
      el.click();
      let started = null, aligned = null;
      while (performance.now() - t0 < 1500) {
        await new Promise((r) => requestAnimationFrame(r));
        const t = performance.now() - t0;
        if (started === null && Math.abs(scrollY - y0) > 0.5) started = t;
        if (Math.abs(N.off(id)) <= tol) aligned ??= t;
        else aligned = null;
      }
      return { started, aligned, already, off: N.off(id), current: N.current() };
    },
    { selector, id, tol: TOL },
  );
}

const navSelector = (phone, id) =>
  phone ? `.bn-line a[href="#${id}"]` : id === "hero" ? ".topbar .brand" : `.topbar .links-nav a[href="#${id}"]`;

async function freshPage(browser, w, h, lang, { introSeen = true } = {}) {
  const phone = w <= 760;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, locale: lang === "ar" ? "ar-SA" : "en-US" });
  await ctx.addInitScript(
    ({ lang, introSeen }) => {
      try {
        localStorage.setItem("lang", lang);
        if (introSeen) sessionStorage.setItem("intro-seen", "1");
      } catch {}
    },
    { lang, introSeen },
  );
  await ctx.addInitScript(HELPERS);
  const page = await ctx.newPage();
  return { ctx, page, phone };
}

// ── The cases ──────────────────────────────────────────────────────────────────────────
const browser = await chromium.launch();
try {
  for (const [w, h] of SIZES) {
    for (const lang of LANGS) {
      const tag = `${w}×${h} ${lang}`;
      const { ctx, page, phone } = await freshPage(browser, w, h, lang);
      await page.goto(`${base}/`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);

      // Every dot or link, forward, then back up and jumping around.
      const order = [...SECTIONS.slice(1), "hero", "work", "gold", "certs", "data"];
      for (const id of order) {
        const r = await clickAndWatch(page, navSelector(phone, id), id);
        if (r.missing) {
          check(`${tag}: ${id} link exists`, false);
          continue;
        }
        const startedOk = r.already || (r.started !== null && r.started < 100);
        check(`${tag}: ${id} starts within 100 ms`, startedOk, `started ${r.started?.toFixed(0)} ms`);
        check(`${tag}: ${id} title under the bar (±${TOL}px) within 1.5 s`, r.aligned !== null, `off by ${r.off.toFixed(1)} px`);
        check(`${tag}: ${id} aria-current`, r.current === id, `current: ${r.current}`);
      }

      // The scrubber (phones): press on the hero's dot, slide to the skills' dot, lift.
      if (phone) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await page.evaluate(() => window.__nav.frame());
        const from = await page.locator('.bn-line a[href="#hero"]').boundingBox();
        const to = await page.locator('.bn-line a[href="#skills"]').boundingBox();
        // A finger (touch events through the DevTools protocol), not a mouse.
        const cdp = await ctx.newCDPSession(page);
        const touch = (type, x, y) =>
          cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: Math.round(x), y: Math.round(y) }] });
        const y = from.y + from.height / 2;
        const x0 = from.x + from.width / 2, x1 = to.x + to.width / 2;
        await touch("touchStart", x0, y);
        for (let k = 1; k <= 6; k++) await touch("touchMove", x0 + ((x1 - x0) * k) / 6, y);
        const label = await page.locator(".bn-scrub").textContent({ timeout: 500 }).catch(() => null);
        await touch("touchEnd", x1, y);
        await page.waitForTimeout(1500);
        const off = await page.evaluate(() => window.__nav.off("skills"));
        const cur = await page.evaluate(() => window.__nav.current());
        check(`${tag}: scrubber shows the dot's name while sliding`, !!label, `label: ${label}`);
        check(`${tag}: scrubber goes to skills on release`, Math.abs(off) <= TOL && cur === "skills", `off ${off.toFixed(1)}, current ${cur}`);
      }

      // The active section at 30 scroll positions.
      const positions = await page.evaluate(() => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const mid = (id) => {
          const r = document.getElementById(id).getBoundingClientRect();
          const top = r.top + scrollY;
          return [top + r.height * 0.4, top + r.height * 0.6].map((y) => Math.round(Math.min(max, y - innerHeight / 2)));
        };
        const even = Array.from({ length: 26 }, (_, i) => Math.round((max * i) / 25));
        return [...even, ...mid("work"), ...mid("certs")];
      });
      for (const y of positions) {
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
        await page.evaluate(() => window.__nav.frame());
        const { exp, cur } = await page.evaluate(() => ({ exp: window.__nav.expected(), cur: window.__nav.current() }));
        check(`${tag}: active section at scroll ${y}`, exp === cur, `expected ${exp}, nav says ${cur}`);
      }

      // Touch targets: the strip's dots, and the petals of Sana's menu.
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(300);
      if (phone) {
        const dots = await page.$$eval(".bn-line a", (as) => as.map((a) => [a.getAttribute("href"), a.getBoundingClientRect().width, a.getBoundingClientRect().height]));
        for (const [href, bw, bh] of dots) check(`${tag}: target ${href} ≥ 44×44`, bw >= 44 && bh >= 44, `${bw}×${bh}`);
      }
      await page.click(".sh-petal");
      await page.waitForTimeout(500);
      const petals = await page.$$eval(".pfan.open .pf-btn", (bs) => bs.map((b) => [b.getAttribute("aria-label"), b.getBoundingClientRect().width, b.getBoundingClientRect().height]));
      check(`${tag}: three petals open`, petals.length === 3, `${petals.length}`);
      for (const [label, bw, bh] of petals) check(`${tag}: petal «${label}» ≥ 44×44`, bw >= 44 && bh >= 44, `${bw.toFixed(1)}×${bh.toFixed(1)}`);
      const sizes = await page.$$eval(".pfan.open .pf-icon", (es) => es.map((e) => +e.getAttribute("width")));
      check(`${tag}: petals are ${phone ? 28 : 32} px`, sizes.every((x) => x === (phone ? 28 : 32)), sizes.join(","));

      // Nothing overlaps: the open petals (targets and names) and any text on the page; petals and each other.
      const hits = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll(".pfan.open .pf-btn, .pfan.open .pf-label")].map((e) => e.getBoundingClientRect());
        const out = [];
        const meet = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        for (let n; (n = walker.nextNode()); ) {
          const p = n.parentElement;
          if (!n.textContent.trim() || !p || p.closest(".pfan, .sr-only, [aria-hidden='true'], .bottom-nav, script, style")) continue;
          if (getComputedStyle(p).visibility === "hidden" || +getComputedStyle(p).opacity === 0) continue;
          range.selectNodeContents(n);
          for (const r of range.getClientRects()) for (const b of boxes) if (r.width && meet(r, b)) out.push(n.textContent.trim().slice(0, 30));
        }
        const targets = [...document.querySelectorAll(".pfan.open .pf-btn")].map((e) => e.getBoundingClientRect());
        for (let i = 0; i < targets.length; i++) for (let j = i + 1; j < targets.length; j++) if (meet(targets[i], targets[j])) out.push(`petal ${i} × petal ${j}`);
        for (const e of document.querySelectorAll(".pfan.open .pf-icon, .pfan.open .pf-label")) {
          const b = e.getBoundingClientRect();
          if (b.left < 12 || b.right > innerWidth - 12) out.push(`«${e.closest("button").getAttribute("aria-label")}» within 12 px of the edge`);
        }
        return [...new Set(out)];
      });
      check(`${tag}: open petals cover no text`, hits.length === 0, hits.join(" | "));
      await page.keyboard.press("Escape");
      await page.waitForTimeout(450);
      check(`${tag}: Esc closes the petals`, (await page.$$(".pfan.open")).length === 0);
      if (phone) {
        const spill = await page.evaluate(() => {
          const nav = document.querySelector(".bottom-nav");
          nav.classList.add("names");
          const r = nav.getBoundingClientRect();
          const out = [...nav.querySelectorAll(".bn-name")]
            .map((n) => [n.textContent, n.getBoundingClientRect()])
            .filter(([, b]) => b.top < r.top || b.bottom > r.bottom || b.left < 0 || b.right > innerWidth)
            .map(([t]) => t);
          // Neighbouring names must not run into each other either.
          const bs = [...nav.querySelectorAll(".bn-name")].map((n) => n.getBoundingClientRect());
          for (let i = 1; i < bs.length; i++) if (Math.min(bs[i].right, bs[i - 1].right) > Math.max(bs[i].left, bs[i - 1].left) + 1) out.push(`names ${i - 1}/${i} meet`);
          nav.classList.remove("names");
          return out;
        });
        check(`${tag}: the strip's names stay in the strip, apart`, spill.length === 0, spill.join(", "));
      }

      // Back returns to the previous section.
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(300);
      await clickAndWatch(page, navSelector(phone, "gold"), "gold");
      await clickAndWatch(page, navSelector(phone, "skills"), "skills");
      await page.goBack();
      await page.waitForTimeout(1500);
      let back = await page.evaluate(() => ({ off: window.__nav.off("gold"), cur: window.__nav.current(), hash: location.hash }));
      check(`${tag}: Back returns to the previous section`, Math.abs(back.off) <= TOL && back.cur === "gold", JSON.stringify(back));
      await page.goBack();
      await page.waitForTimeout(1500);
      back = await page.evaluate(() => ({ y: scrollY, cur: window.__nav.current() }));
      check(`${tag}: Back again returns to the hero`, back.y <= 1 && back.cur === "hero", JSON.stringify(back));
      await ctx.close();

      // Links opened directly (a new visitor: no intro seen).
      for (const hash of ["#work", "#certs", "#brief-data-analyst", "#work-taif-rose"]) {
        const d = await freshPage(browser, w, h, lang, { introSeen: false });
        await d.page.goto(`${base}/${hash}`, { waitUntil: "load" });
        await d.page.waitForTimeout(2600);
        const r = await d.page.evaluate((hash) => {
          const N = window.__nav;
          if (hash === "#work" || hash === "#certs") {
            const id = hash.slice(1);
            return { ok: Math.abs(N.off(id)) <= 4 && N.current() === id, info: `off ${N.off(id).toFixed(1)}, current ${N.current()}` };
          }
          if (hash.startsWith("#brief-")) {
            const d = document.querySelector("dialog.brief-dialog[open]");
            return { ok: !!d && !!d.querySelector("#bp-name"), info: d ? "open" : "no brief dialog" };
          }
          const v = document.querySelector("dialog[open]");
          const row = document.querySelector('[data-work="taif-rose"]');
          let y = 0;
          for (let n = row; n; n = n.offsetParent) y += n.offsetTop;
          const off = y - scrollY - (N.bar() + 12);
          return { ok: !!v && Math.abs(off) <= 4, info: `${v ? "viewer open" : "no viewer"}, row off ${off.toFixed(1)}` };
        }, hash);
        check(`${tag}: ${hash} opened directly`, r.ok, r.info);
        await d.ctx.close();
      }
      console.log(`… ${tag} done (${pass} passed, ${fails.length} failed so far)`);
    }
  }
} finally {
  await browser.close();
  await server?.close();
}

for (const f of fails) console.log(f);
console.log(`\n${fails.length ? "✗" : "✓"} test-nav: ${pass} passed, ${fails.length} failed (${pass + fails.length} cases)`);
process.exit(fails.length ? 1 : 0);
