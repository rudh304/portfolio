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
//   • the rose (at 390, 430, 1024, 1440): each of its 12 petals reaches its place by pointer (mouse; on phones a
//     first touch lights it, a second opens it) and by keyboard (Tab in, arrows round, Enter); the lit petal's name
//     and picture cross no heading or paragraph; a slide round it moves the light; a touch outside puts it out; Esc
//     leaves it
//   • «النقاط التي وجدتُها»: a carousel region; four 44×44 dots; each finding opens its story; a swipe (phones);
//     turning by itself and stopping when pointed at (computers)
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
        if (introSeen) {
          sessionStorage.setItem("intro-seen", "1");
          sessionStorage.setItem("rose-introduced", "1"); // no running light round the rose under the tests
        }
      } catch {}
    },
    { lang, introSeen },
  );
  await ctx.addInitScript(HELPERS);
  const page = await ctx.newPage();
  return { ctx, page, phone };
}

// ── V8: the rose as the site's index, and «النقاط التي وجدتُها» ─────────────────────────────
const ROSE_SIZES = [390, 430, 1024, 1440];

/** Seen heading or paragraph text that a box crosses (the rose's own panel, line and hint excepted). */
const crossesText = (page, boxSel) =>
  page.evaluate((boxSel) => {
    const boxes = [...document.querySelectorAll(boxSel)].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.height);
    const meet = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
    const out = new Set();
    const range = document.createRange();
    for (const el of document.querySelectorAll("h1, h2, h3, p")) {
      if (el.closest(".rose-panel, .rose-cap, .rose-hint, .sr-only, #intro, .fd-sizer, .bottom-nav")) continue;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode()); ) {
        const p = n.parentElement;
        if (!n.textContent.trim() || p.closest(".sr-only, .fd-sizer")) continue;
        const cs = getComputedStyle(p);
        if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) for (const b of boxes) if (r.width && meet(r, b)) out.add(n.textContent.trim().slice(0, 30));
      }
    }
    for (const b of boxes) if (b.left < 0 || b.right > innerWidth) out.add("off screen");
    return [...out];
  }, boxSel);

/** Back to the hero with nothing open, the rose laid out. */
async function toRose(page) {
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
  await page.keyboard.press("Escape").catch(() => {});
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => document.querySelectorAll("a[data-petal]").length === 12, null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(350);
}

/** Where a petal leads, read from its link: a work (#work-<id>), a section (#skills, #certs) or Sana's menu (#hero). */
const petalDest = (page, k) => page.$eval(`a[data-petal="${k}"]`, (a) => ({ href: a.getAttribute("href"), label: a.getAttribute("aria-label") }));

/** Whether the petal reached its place, with a short note. */
async function reached(page, dest) {
  if (dest.href.startsWith("#work-")) {
    const t = await page
      .waitForFunction(() => document.querySelector("dialog.work-modal[open] #wm-title")?.textContent, null, { timeout: 2000 })
      .then((h) => h.jsonValue())
      .catch(() => null);
    return { ok: !!t && dest.label.includes(t.trim()), note: `viewer: ${t}` };
  }
  if (dest.href === "#hero") {
    // The fan is a 0×0 anchor for its petals: attached and open is what counts.
    const ok = await page.waitForSelector("#sh-fan.open", { state: "attached", timeout: 1500 }).then(() => true).catch(() => false);
    const why = ok ? "" : await page.evaluate(() => JSON.stringify({ fan: document.querySelector("#sh-fan")?.className, exp: document.querySelector(".sh-petal")?.getAttribute("aria-expanded"), act: document.activeElement?.tagName, hash: location.hash, scene: window.__nav.current() }));
    return { ok, note: ok ? "Sana's menu open" : `no menu ${why}` };
  }
  const id = dest.href.slice(1);
  await page.waitForTimeout(1500);
  const r = await page.evaluate((id) => ({ off: window.__nav.off(id), cur: window.__nav.current() }), id);
  return { ok: Math.abs(r.off) <= 4 && r.cur === id, note: `off ${r.off.toFixed(1)}, current ${r.cur}` };
}

const touchSession = async (ctx, page) => {
  const cdp = await ctx.newCDPSession(page);
  return (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: Math.round(x), y: Math.round(y) }] });
};

async function roseCases(page, ctx, tag, phone, lang) {
  // Pointer: computers point then click; phones touch once (lit, with its line), then again (open).
  for (let k = 0; k < 12; k++) {
    await toRose(page);
    const dest = await petalDest(page, k);
    const sel = `a[data-petal="${k}"] .rx-hit`;
    if (phone) await page.tap(sel);
    else await page.hover(sel);
    await page.waitForTimeout(350);
    const lit = await page.evaluate(() => document.querySelector("a[data-petal].on")?.getAttribute("data-petal"));
    const name = await page.evaluate((ph) => document.querySelector(ph ? ".rc-text b" : ".rp-name")?.textContent ?? null, phone);
    check(`${tag}: petal ${k} lights on ${phone ? "a first touch" : "pointing"} and shows its name`, lit === String(k) && !!name, `lit ${lit}, name ${name}`);
    const hits = await crossesText(page, phone ? ".rc-line, .rc-line > *" : ".rose-panel, .rose-panel > *");
    check(`${tag}: petal ${k}'s name and picture cross no heading or paragraph`, hits.length === 0, hits.join(" | "));
    if (phone) {
      const opened = await page.evaluate(() => !!document.querySelector("dialog[open], #sh-fan.open"));
      check(`${tag}: petal ${k}: a first touch does not open it`, !opened);
      await page.tap(sel);
    } else await page.click(sel);
    const r = await reached(page, dest);
    check(`${tag}: petal ${k} (${dest.href}) by ${phone ? "touch" : "mouse"} reaches its place`, r.ok, r.note);
  }

  // Keyboard: Tab comes into the rose (one stop), the arrows go round it, Enter opens, Esc leaves.
  await toRose(page);
  await page.evaluate(() => document.activeElement?.blur?.());
  let stops = 0, inRose = false;
  for (let n = 0; n < 80 && !inRose; n++) {
    await page.keyboard.press("Tab");
    stops++;
    inRose = await page.evaluate(() => !!document.activeElement?.matches?.("a[data-petal]"));
  }
  check(`${tag}: Tab comes into the rose`, inRose, `after ${stops} stops`);
  const tabStops = await page.evaluate(() => [...document.querySelectorAll("a[data-petal]")].filter((a) => a.tabIndex === 0).length);
  check(`${tag}: the rose is one Tab stop`, tabStops === 1, `${tabStops} stops`);
  const next = lang === "ar" ? "ArrowLeft" : "ArrowRight";
  for (let k = 0; k < 12; k++) {
    await toRose(page);
    await page.focus(`a[data-petal="0"]`);
    for (let j = 0; j < k; j++) await page.keyboard.press(next);
    const at = await page.evaluate(() => document.activeElement?.getAttribute("data-petal"));
    const dest = await petalDest(page, k);
    await page.keyboard.press("Enter");
    const r = await reached(page, dest);
    check(`${tag}: petal ${k} by keyboard (arrows, Enter) reaches its place`, at === String(k) && r.ok, `focused ${at}; ${r.note}`);
  }
  await toRose(page);
  await page.focus(`a[data-petal="3"]`);
  await page.keyboard.press("Escape");
  const out = await page.evaluate(() => ({ el: document.activeElement?.id, lit: !!document.querySelector("a[data-petal].on") }));
  check(`${tag}: Esc leaves the rose`, out.el === "hero" && !out.lit, JSON.stringify(out));

  if (phone) {
    // A finger sliding round the rose carries the light; lifting it opens nothing.
    await toRose(page);
    const touch = await touchSession(ctx, page);
    const box = (k) => page.locator(`a[data-petal="${k}"] .rx-hit`).boundingBox();
    const [a, b] = [await box(2), await box(4)];
    const p0 = { x: a.x + a.width / 2, y: a.y + a.height / 2 }, p1 = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await touch("touchStart", p0.x, p0.y);
    for (let s = 1; s <= 8; s++) await touch("touchMove", p0.x + ((p1.x - p0.x) * s) / 8, p0.y + ((p1.y - p0.y) * s) / 8);
    await touch("touchEnd", p1.x, p1.y);
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ lit: document.querySelector("a[data-petal].on")?.getAttribute("data-petal") ?? null, open: !!document.querySelector("dialog[open]") }));
    check(`${tag}: a slide round the rose moves the light and opens nothing`, st.lit !== null && st.lit !== "2" && !st.open, JSON.stringify(st));
    // A touch outside the rose puts the light out.
    await page.tap("#nm");
    await page.waitForTimeout(200);
    check(`${tag}: a touch outside the rose puts the light out`, !(await page.evaluate(() => !!document.querySelector("a[data-petal].on"))));
  }
}

async function findingsCases(page, ctx, tag, phone, lang) {
  await toRose(page);
  const current = () => page.evaluate(() => [...document.querySelectorAll(".fd-dots button")].findIndex((b) => b.getAttribute("aria-current") === "true"));
  const region = await page.$eval(".finds", (r) => `${r.getAttribute("role")} ${r.getAttribute("aria-roledescription")}`);
  check(`${tag}: the findings are a carousel region`, region === "region carousel", region);
  // The four dots: 44×44 buttons with a name, and they choose the finding.
  const dots = await page.$$eval(".fd-dots button", (bs) => bs.map((b) => [b.getAttribute("aria-label"), b.getBoundingClientRect().width, b.getBoundingClientRect().height]));
  check(`${tag}: the findings have four dots`, dots.length === 4, `${dots.length}`);
  for (const [label, bw, bh] of dots) check(`${tag}: findings dot «${label}» is a 44×44 target`, !!label && bw >= 44 && bh >= 44, `${bw}×${bh}`);
  // Each finding opens its story.
  const stories = [
    { sel: "dialog.cs-dialog[open] #cs-taif-rose" },
    { sel: "dialog.work-modal[open]", title: lang === "ar" ? "رحلة الذكاء" : "AI Journey" },
    { sel: "dialog.cs-dialog[open] #cs-rasin-center" },
    { sel: "dialog.work-modal[open]", title: lang === "ar" ? "جرير" : "Jarir" },
  ];
  for (let n = 0; n < 4; n++) {
    await toRose(page);
    await page.click(`.fd-dots button:nth-child(${n + 1})`);
    check(`${tag}: findings dot ${n + 1} shows finding ${n + 1}`, (await current()) === n);
    if (phone) await page.tap(".fd-slide:not(.fd-sizer)");
    else await page.click(".fd-slide:not(.fd-sizer)");
    const ok = await page.waitForSelector(stories[n].sel, { timeout: 2000 }).then(() => true).catch(() => false);
    const t = ok && stories[n].title ? await page.$eval("dialog.work-modal[open] #wm-title", (e) => e.textContent) : null;
    check(`${tag}: finding ${n + 1} opens its story`, ok && (!stories[n].title || t.includes(stories[n].title)), t ?? (ok ? "" : "not opened"));
  }
  await toRose(page);
  if (phone) {
    // A swipe goes to the next one (in reading direction) and opens nothing.
    await page.click(".fd-dots button:nth-child(1)");
    const touch = await touchSession(ctx, page);
    const b = await page.locator(".fd-slide:not(.fd-sizer)").boundingBox();
    const y = b.y + b.height / 2, x0 = b.x + b.width * (lang === "ar" ? 0.2 : 0.8), x1 = b.x + b.width * (lang === "ar" ? 0.8 : 0.2);
    await touch("touchStart", x0, y);
    for (let s = 1; s <= 6; s++) await touch("touchMove", x0 + ((x1 - x0) * s) / 6, y);
    await touch("touchEnd", x1, y);
    await page.waitForTimeout(300);
    const st = { cur: await current(), open: await page.evaluate(() => !!document.querySelector("dialog[open]")) };
    check(`${tag}: a swipe on the findings goes to the next one`, st.cur === 1 && !st.open, JSON.stringify(st));
  } else {
    // Turning by itself every 5 s; pointing at it stops that.
    await page.mouse.move(5, 300);
    await page.waitForTimeout(4300); // a dot press pauses it for 4 s
    const a = await current();
    await page.waitForTimeout(5600);
    const b2 = await current();
    check(`${tag}: the findings turn by themselves`, a !== b2, `${a} → ${b2}`);
    await page.hover(".fd-slide:not(.fd-sizer)");
    const c = await current();
    await page.waitForTimeout(5600);
    check(`${tag}: pointing at the findings stops them turning`, (await current()) === c);
    await page.mouse.move(5, 300);
  }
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
      // V8: the rose and the findings (at 390, 430, 1024 and 1440).
      if (ROSE_SIZES.includes(w)) {
        await roseCases(page, ctx, tag, phone, lang);
        await findingsCases(page, ctx, tag, phone, lang);
      }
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
