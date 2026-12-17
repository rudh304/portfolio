// The living background, ported from design/prototype-v3.html: 850 points on a fixed canvas, pulled by springs
// toward targets that change with the section on screen (src/lib/scene.ts).
//   hero → a 12-petal rose blooming (petal 9 gold) · gold → a teal cluster of 845 + 5 far gold points
//   data → five columns: works per field (computed from the data) · work/certs → faint drifting dust
//   skills → three orbiting rings · contact → the rose again, smaller
// The mouse pushes points away (not while a petal of the rose is lit), a click (or a touch) bursts them (Sana's spark, not a dot, follows the cursor:
// src/components/SanaSpark.tsx). The rose stays unseen until the intro has gone (it is the first thing to appear).
// Paused while the tab is hidden; DPR ≤ 2; reduced motion draws each scene's final state.
// Phones (< 760 px): the hero, golden points, data and contact scenes are laid out inside their section's
// .scene-slot (an empty place under the text) and move with it as the page scrolls, so no point or label ever
// sits on the text or under the bottom strip.
// In English (LTR) the layout mirrors so the rose stays opposite the text. The rose and the golden points are
// fitted into the space beside each section's text (measured with getBoundingClientRect), never over it.
// The hero's rose is also the site's index (src/lib/rose.ts, src/components/RoseIndex.tsx): its place is published
// each time it is laid out (on phones it leaves a band under it for the lit petal's line), and the lit petal's points
// grow and glow in its colour while the others fade to 40% (with reduced motion, only the colour changes).

import { useEffect, useRef, useState } from "react";
import { BEYOND, CATEGORIES, type Category } from "../agent/knowledge";
import { WORKS } from "../data/projects";
import { useLang } from "../lib/i18n";
import { textEdge } from "../lib/layout";
import { getRose, PET, PETALS, REACH, setRoseGeom, subscribeRose } from "../lib/rose";
import { getScene, getStage, isReady, REVEAL, subscribeScene, type Scene } from "../lib/scene";

const N = 850;
const PC = ["#F4A6C1", "#E77FA6", "#D9578A", "#C23B72", "#F7C6D7"];
const GOLD = "#E2B04A";
const TEAL = "#00B3A4";
const ROSE = "#D9578A";

/** The five fields for the data scene: real counts from the works. */
const FIELD_COLORS: Record<Category, string> = { dashboards: GOLD, web: TEAL, ai: ROSE, systems: TEAL, security: ROSE };
export const FIELDS = (Object.keys(CATEGORIES) as Category[]).map((c) => ({
  id: c,
  count: WORKS.filter((w) => w.categories.includes(c)).length,
  color: FIELD_COLORS[c],
}));

/** The five golden points: skills from outside the major (BEYOND), in the prototype's order. */
const GOLDEN_IDS = ["writing", "design", "presenting", "learning-design", "prompting"] as const;
for (const id of GOLDEN_IDS) if (!BEYOND.some((b) => b.id === id)) throw new Error(`Golden point "${id}" is not in BEYOND`);

interface P {
  x: number; y: number; vx: number; vy: number; tx: number; ty: number;
  s: number; ts: number; c: string; k: number; a: number; ta: number;
  r1: number; r2: number; g1: number; g2: number;
  ang?: number; R?: number; g?: number;
  pk?: number; // the rose's petal this point belongs to
}

type Label = { x: number; y: number; text: string; kind: "gold" | "data"; count?: number; width?: number };

const gauss = () => {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** Phones: the band under the hero's rose for the lit petal's line (or the hint). */
export const ROSE_CAPTION = 52;
const MIN_ROSE = 110; // below this radius the rose would be a smudge: it moves behind the text, faded

export function ParticleField() {
  const { s, dir } = useLang();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [labels, setLabels] = useState<{ scene: Scene; items: Label[] }>({ scene: "hero", items: [] });
  // Latest copy and direction, read by the animation loop without restarting it.
  const live = useRef({ s, dir });
  live.current = { s, dir };
  const retarget = useRef<() => void>(() => {});

  useEffect(() => retarget.current(), [s, dir]);

  useEffect(() => {
    const cv = canvasRef.current!;
    const cx = cv.getContext("2d")!;
    const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1;
    let scene: Scene = getScene();
    let bloom = RM ? 1 : 0;
    let t = 0;
    let raf = 0;
    let lastLit: number | null = null, quick = 0;

    const P: P[] = Array.from({ length: N }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: 0, vy: 0, tx: 0, ty: 0,
      s: 1, ts: 1, c: ROSE, k: 0.012 + Math.random() * 0.02, a: 0, ta: 1,
      r1: Math.random(), r2: Math.random(), g1: gauss(), g2: gauss(),
    }));
    const mouse = { x: -999, y: -999 };
    const mob = () => w < 760;
    // Phones: the scene's place on the page, and where it was when the scene was laid out.
    const slot = { el: null as HTMLElement | null, top: 0 };
    const SLOT_SCENES = new Set<Scene>(["hero", "gold", "data", "contact"]);
    const labelsEl = () => document.getElementById("labels");
    /** How far the slot has scrolled since the layout: the whole scene follows it. */
    const shift = () => (slot.el ? slot.el.getBoundingClientRect().top - slot.top : 0);

    function rose(cxp: number, cyp: number, R: number) {
      P.forEach((p, i) => {
        const k = i % 12, L = R * PET[k] * bloom, u = p.r1;
        const r = L * (0.12 + 0.88 * Math.pow(u, 0.7));
        const wd = (Math.PI / 12) * 0.85 * Math.pow(Math.sin(Math.PI * Math.min(0.97, u * 0.9 + 0.06)), 0.9);
        const v = (p.r2 - 0.5) * 2;
        const th = -Math.PI / 2 + (k * Math.PI) / 6 + Math.sign(v) * Math.pow(Math.abs(v), 0.6) * wd;
        p.tx = cxp + Math.cos(th) * r;
        p.ty = cyp + Math.sin(th) * r;
        p.c = k === 9 ? GOLD : PC[(k * 7) % 5];
        p.ts = k === 9 ? 1.8 : 1.5;
        p.ta = getStage() >= REVEAL.rose ? 1 : 0;
        p.pk = k;
      });
    }

    function targets() {
      const { s, dir } = live.current;
      const items: Label[] = [];
      slot.el = mob() && SLOT_SCENES.has(scene) ? document.querySelector<HTMLElement>(`#${scene} .scene-slot`) : null;
      const sr = slot.el?.getBoundingClientRect();
      if (sr) slot.top = sr.top;
      P.forEach((p) => (p.pk = undefined));
      let geom: Parameters<typeof setRoseGeom>[0] = null;
      if (sr && scene === "hero") {
        // Phone: the rose fills its place under the text, at full strength, above a band for the lit petal's line.
        const hh = sr.height - ROSE_CAPTION, R = (Math.min(sr.width, hh) / 2 - 6) / REACH;
        rose(sr.left + sr.width / 2, sr.top + hh / 2, R);
        geom = { frame: "slot", x: sr.width / 2, y: hh / 2, R, mirror: dir === "ltr" };
      } else if (sr && scene === "contact") {
        rose(sr.left + sr.width / 2, sr.top + sr.height / 2, (Math.min(sr.width, sr.height) / 2 - 6) / REACH);
      } else if (sr && scene === "gold") {
        // Phone: five rows inside the place, labels alternating sides, each label above its point and inside the
        // place; the teal cluster in the middle.
        cx.font = "600 14px 'Alexandria Variable', sans-serif";
        const LABEL_H = 36, ABOVE = 26, top = sr.top + ABOVE + LABEL_H + 4, bottom = sr.bottom - 10;
        const step = (bottom - top) / 4, c0 = sr.left + sr.width / 2, c1 = sr.top + sr.height / 2;
        const sd = Math.min(sr.width, sr.height) * 0.1;
        P.forEach((p, i) => {
          if (i < 5) {
            const half = cx.measureText(s.gold.labels[GOLDEN_IDS[i]]).width / 2 + 15;
            const lo = sr.left + 6 + half, hi = sr.right - 6 - half;
            p.tx = i % 2 === 0 ? hi : lo;
            if (lo > hi) p.tx = c0;
            p.ty = top + i * step;
            p.c = GOLD; p.ts = 6; p.ta = 1;
            items.push({ x: p.tx, y: p.ty, text: s.gold.labels[GOLDEN_IDS[i]], kind: "gold" });
          } else {
            p.tx = Math.max(sr.left + 4, Math.min(sr.right - 4, c0 + p.g1 * sd * 1.3));
            p.ty = Math.max(sr.top + 4, Math.min(sr.bottom - 4, c1 + p.g2 * sd));
            p.c = p.r1 < 0.5 ? TEAL : "#3ad1c4"; p.ts = 1.1; p.ta = 0.75;
          }
        });
      } else if (sr && scene === "data") {
        // Phone: five columns inside the place, their names (wrapped) under them, still inside it.
        const LABELS = 100;
        const x0 = sr.left + 2, x1 = sr.right - 2, base = sr.bottom - LABELS, top = sr.top + 8;
        const B = FIELDS.length, col = (x1 - x0) / B, bw = col * 0.62, tot = FIELDS.reduce((a, f) => a + f.count, 0);
        const max = Math.max(...FIELDS.map((f) => f.count));
        let i = 0;
        FIELDS.forEach((f, bi) => {
          const n = bi === B - 1 ? N - i : Math.round((f.count / tot) * N), cxp = x1 - (bi + 0.5) * col, colH = ((base - top) * f.count) / max;
          items.push({ x: cxp, y: base + 10, text: s.data.fields[f.id], kind: "data", count: f.count, width: col - 4 });
          for (let j = 0; j < n && i < N; j++, i++) {
            const p = P[i];
            p.tx = cxp + (p.r1 - 0.5) * bw;
            p.ty = base - p.r2 * colH;
            p.c = f.color; p.ts = 1.1; p.ta = 0.9;
          }
        });
      } else if (scene === "hero" || scene === "contact") {
        const m = mob(), contact = scene === "contact";
        let R = Math.min(w, h) * (m ? 0.3 : 0.36) * (contact ? 0.7 : 1);
        let c0 = m ? w * 0.5 : w * 0.28;
        let alpha = 1;
        const edge = m ? null : textEdge(contact ? "#contact .k, #contact h2, #contact .coop, #contact .cc-line" : "#hero .who, #hero .name", w, dir === "ltr");
        if (edge !== null) {
          const free = edge - 24;
          if (c0 + R * REACH > free) {
            R = Math.min(R, free / (2 * REACH));
            c0 = free / 2;
          }
          if (R < MIN_ROSE) {
            R = Math.min(w, h) * 0.3 * (contact ? 0.7 : 1);
            c0 = w * 0.28;
            alpha = contact ? 0.3 : 0.35;
          }
        } else if (m) alpha = contact ? 0.3 : 0.35; // narrow screens: behind the text, faded
        rose(c0, m ? h * 0.32 : h * 0.52, R);
        // Only a rose of its own, clear of the text, is an index (a faded one behind the text is not).
        if (!contact && !m && alpha === 1 && edge !== null) {
          const ltr = dir === "ltr", freeHi = edge - 24;
          geom = { frame: "fixed", x: ltr ? w - c0 : c0, y: h * 0.52, R, mirror: ltr, free: ltr ? { lo: w - freeHi, hi: w } : { lo: 0, hi: freeHi } };
        }
        if (alpha < 1) P.forEach((p) => (p.ta = alpha));
      } else if (scene === "gold") {
        const out = [[0.62, -0.7], [-0.85, -0.35], [0.9, 0.45], [-0.55, 0.8], [0.2, 1]];
        const edge = mob() ? null : textEdge("#gold .k, #gold h2, #gold .lead", w, dir === "ltr");
        const m = edge === null || edge < 380;
        let c0 = m ? w * 0.5 : w * 0.27;
        const c1 = m ? h * 0.66 : h * 0.55, sd = Math.min(w, h) * 0.08;
        const D = Math.min(w, h) * (m ? 0.34 : 0.38);
        let Dx = D * (m ? 0.75 : 0.7);
        if (!m) {
          // Keep every label (centred on its point) inside the free space before the text.
          const free = edge - 24;
          c0 = Math.min(c0, free / 2);
          cx.font = "600 14px 'Alexandria Variable', sans-serif";
          GOLDEN_IDS.forEach((id, i) => {
            const half = cx.measureText(s.gold.labels[id]).width / 2 + 14, ox = out[i][0];
            if (ox > 0) Dx = Math.min(Dx, (free - 12 - half - c0) / ox);
            else if (ox < 0) Dx = Math.min(Dx, (c0 - 12 - half) / -ox);
          });
          Dx = Math.max(0, Dx);
        }
        P.forEach((p, i) => {
          if (i < 5) {
            p.tx = c0 + out[i][0] * Dx;
            p.ty = c1 + out[i][1] * D * 0.8;
            p.c = GOLD; p.ts = 7; p.ta = 1;
            items.push({ x: p.tx, y: p.ty, text: s.gold.labels[GOLDEN_IDS[i]], kind: "gold" });
          } else {
            p.tx = c0 + p.g1 * sd * 1.3;
            p.ty = c1 + p.g2 * sd;
            p.c = p.r1 < 0.5 ? TEAL : "#3ad1c4"; p.ts = 1.1; p.ta = 0.75;
          }
        });
      } else if (scene === "data") {
        const m = mob();
        const x0 = m ? w * 0.04 : w * 0.05, x1 = m ? w * 0.96 : w * 0.5, base = m ? h * 0.86 : h * 0.78, top = m ? h * 0.66 : h * 0.25;
        const B = FIELDS.length, slot = (x1 - x0) / B, bw = slot * 0.62, tot = FIELDS.reduce((a, f) => a + f.count, 0);
        const max = Math.max(...FIELDS.map((f) => f.count));
        let i = 0;
        FIELDS.forEach((f, bi) => {
          const n = bi === B - 1 ? N - i : Math.round((f.count / tot) * N), cxp = x1 - (bi + 0.5) * slot, colH = ((base - top) * f.count) / max;
          items.push({ x: cxp, y: base + 14, text: s.data.fields[f.id], kind: "data", count: f.count, width: slot - 6 });
          for (let j = 0; j < n && i < N; j++, i++) {
            const p = P[i];
            p.tx = cxp + (p.r1 - 0.5) * bw;
            p.ty = base - p.r2 * colH;
            p.c = f.color; p.ts = 1.1; p.ta = 0.9;
          }
        });
      } else if (scene === "work" || scene === "certs") {
        P.forEach((p) => {
          p.tx = p.r1 * w; p.ty = p.r2 * h;
          p.c = p.r1 < 0.33 ? ROSE : p.r1 < 0.66 ? TEAL : GOLD;
          p.ts = 0.9; p.ta = 0.25;
        });
      } else if (scene === "skills") {
        const orb = document.getElementById("orb");
        if (orb) {
          const o = orb.getBoundingClientRect(), c0 = o.left + o.width / 2, c1 = o.top + o.height / 2;
          const rr = [0.36, 0.6, 0.86], hc = [GOLD, ROSE, TEAL];
          P.forEach((p, i) => {
            const g = i % 3, a = p.r1 * Math.PI * 2, R = (o.width / 2) * rr[g] + (p.r2 - 0.5) * 10;
            p.tx = c0 + Math.cos(a) * R; p.ty = c1 + Math.sin(a) * R;
            p.c = hc[g]; p.ts = 0.9; p.ta = 0.45; p.ang = a; p.R = R; p.g = g;
          });
        }
      }
      // Mirror for LTR (the skills orbit is centred, so it needs no mirroring).
      if (dir === "ltr" && scene !== "skills") {
        P.forEach((p) => (p.tx = w - p.tx));
        items.forEach((l) => (l.x = w - l.x));
      }
      if (scene !== "skills") P.forEach((p) => (p.R = undefined));
      setRoseGeom(geom);
      setLabels({ scene, items });
    }

    const snap = () => P.forEach((p) => { p.x = p.tx; p.y = p.ty; p.a = p.ta; p.s = p.ts; });
    const moveLabels = (dy: number) => {
      const l = labelsEl();
      if (l) l.style.transform = dy ? `translateY(${dy}px)` : "";
    };
    /** The lit petal (hero only): pointed at, touched or focused (the others fade), or the introduction's light. */
    const lit = () => {
      if (scene !== "hero") return { k: null as number | null, dim: false };
      const r = getRose();
      return r.focus !== null ? { k: r.focus, dim: true } : { k: r.pulse, dim: false };
    };
    // Reduced motion: still points, so a lit petal only changes colour.
    const draw = () => {
      const dy = shift(), hl = lit().k;
      cx.clearRect(0, 0, w, h);
      for (const p of P) {
        cx.globalAlpha = p.a; cx.fillStyle = hl !== null && p.pk === hl ? PETALS[hl].color : p.c;
        cx.beginPath(); cx.arc(p.x, p.y + dy, p.s, 0, 6.283); cx.fill();
      }
      cx.globalAlpha = 1;
      moveLabels(dy);
    };

    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      // The drawing surface is exactly the visible screen (svh/vh in CSS is only the first guess).
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targets();
      if (RM) { snap(); draw(); }
    }

    function frame() {
      t += 1;
      if (getStage() >= REVEAL.rose && scene === "hero" && bloom < 1) { bloom = Math.min(1, bloom + 0.012); targets(); }
      if (scene === "skills") {
        const orb = document.getElementById("orb");
        if (orb) {
          const o = orb.getBoundingClientRect(), c0 = o.left + o.width / 2, c1 = o.top + o.height / 2, sp = [60, 90, 130];
          P.forEach((p) => {
            if (p.R == null) return;
            const a = p.ang! + ((t / 60) * Math.PI * 2) / sp[p.g!];
            p.tx = c0 + Math.cos(a) * p.R; p.ty = c1 + Math.sin(a) * p.R;
          });
        }
      }
      const dy = shift(), { k: hl, dim } = lit();
      // A petal lights up quickly (and goes back as quickly); scenes change slowly.
      if (hl !== lastLit) { lastLit = hl; quick = 24; }
      const ks = quick > 0 ? 0.2 : 0.06, ka = quick > 0 ? 0.2 : 0.05;
      if (quick > 0) quick--;
      cx.clearRect(0, 0, w, h);
      for (const p of P) {
        let tx = p.tx, ty = p.ty;
        if (scene === "work" || scene === "certs") { tx += Math.sin(t * 0.004 + p.r2 * 20) * 30; ty += Math.cos(t * 0.005 + p.r1 * 20) * 30; }
        else { tx += Math.sin(t * 0.02 + p.r1 * 30) * 1.5; ty += Math.cos(t * 0.02 + p.r2 * 30) * 1.5; }
        p.vx += (tx - p.x) * p.k; p.vy += (ty - p.y) * p.k;
        const ex = p.x - mouse.x, ey = p.y + dy - mouse.y, d2 = ex * ex + ey * ey;
        if (d2 < 12000 && !dim) { const f = ((12000 - d2) / 12000) * 2.2, d = Math.sqrt(d2) || 1; p.vx += (ex / d) * f; p.vy += (ey / d) * f; }
        p.vx *= 0.86; p.vy *= 0.86; p.x += p.vx; p.y += p.vy;
        const on = hl !== null && p.pk === hl;
        const ts = on ? p.ts * 1.9 : p.ts, ta = dim && !on && p.pk !== undefined ? p.ta * 0.4 : p.ta;
        p.s += (ts - p.s) * ks; p.a += (ta - p.a) * ka;
        cx.globalAlpha = p.a; cx.fillStyle = on ? PETALS[hl].color : p.c;
        if (on) { cx.shadowColor = PETALS[hl].color; cx.shadowBlur = 8; }
        cx.beginPath(); cx.arc(p.x, p.y + dy, p.s, 0, 6.283); cx.fill();
        if (on) cx.shadowBlur = 0;
      }
      cx.globalAlpha = 1;
      moveLabels(dy);
      raf = document.hidden ? 0 : requestAnimationFrame(frame);
    }

    function burst(x: number, y: number) {
      if (RM) return;
      const sy = shift();
      for (const p of P) {
        const dx = p.x - x, dy = p.y + sy - y, d = Math.hypot(dx, dy) || 1;
        if (d < 170) { const f = ((170 - d) / 170) * 14; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      }
    }

    const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = -999; };
    let tt: ReturnType<typeof setTimeout> | undefined;
    const touchAt = (e: TouchEvent) => { const q = e.touches[0]; if (!q) return; mouse.x = q.clientX; mouse.y = q.clientY; clearTimeout(tt); };
    const onTouchStart = (e: TouchEvent) => { touchAt(e); burst(mouse.x, mouse.y); };
    const onTouchEnd = () => { tt = setTimeout(() => (mouse.x = -999), 250); };
    const onDown = (e: MouseEvent) => burst(e.clientX, e.clientY);
    const onVisible = () => { if (!document.hidden && !RM && !raf) raf = requestAnimationFrame(frame); };
    const unsub = subscribeScene(() => {
      const next = getScene();
      if (next !== scene) { scene = next; targets(); if (RM) { snap(); draw(); } }
      if (RM && isReady()) { bloom = 1; targets(); snap(); draw(); }
    });
    retarget.current = () => { targets(); if (RM) { snap(); draw(); } };
    const unsubRose = subscribeRose(() => RM && draw());

    const onScroll = () => { if (RM && slot.el) draw(); };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", size);
    addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchmove", touchAt, { passive: true });
    addEventListener("touchend", onTouchEnd, { passive: true });
    addEventListener("mousedown", onDown);
    document.addEventListener("visibilitychange", onVisible);
    size();
    document.fonts?.ready.then(() => retarget.current());
    if (RM) { bloom = 1; targets(); snap(); draw(); } else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tt);
      unsub();
      unsubRose();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", size);
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", touchAt);
      removeEventListener("touchend", onTouchEnd);
      removeEventListener("mousedown", onDown);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const showLabels = labels.scene === "gold" || labels.scene === "data";
  return (
    <>
      <canvas id="cv" ref={canvasRef} aria-hidden="true" />
      <div id="labels" className={showLabels ? "on" : ""} aria-hidden="true">
        {showLabels &&
          labels.items.map((l, i) =>
            l.kind === "data" ? (
              <span key={i} className="data" style={{ left: l.x, top: l.y, width: l.width }}>
                <b>{l.count}</b>
                {l.text}
              </span>
            ) : (
              <span key={i} style={{ left: l.x, top: l.y - 26 }}>
                {l.text}
              </span>
            ),
          )}
      </div>
    </>
  );
}
