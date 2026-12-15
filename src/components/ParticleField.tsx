// The living background, ported from design/prototype-v3.html: 850 points on a fixed canvas, pulled by springs
// toward targets that change with the section on screen (src/lib/scene.ts).
//   hero → a 12-petal rose blooming (petal 9 gold) · gold → a teal cluster of 845 + 5 far gold points
//   data → five columns: works per field (computed from the data) · work/certs → faint drifting dust
//   skills → three orbiting rings · contact → the rose again, smaller
// The mouse pushes points away, a click (or a touch) bursts them; the visitor's own gold dot follows the cursor
// on devices with a mouse. The rose stays unseen until the intro types <rose bloom />. Paused while the tab is hidden; DPR ≤ 2; reduced motion draws each scene's final state.
// In English (LTR) the layout mirrors so the rose stays opposite the text. The rose and the golden points are
// fitted into the space beside each section's text (measured with getBoundingClientRect), never over it.

import { useEffect, useRef, useState } from "react";
import { BEYOND, CATEGORIES, type Category } from "../agent/knowledge";
import { WORKS } from "../data/projects";
import { useLang } from "../lib/i18n";
import { getScene, getStage, isReady, subscribeScene, type Scene } from "../lib/scene";

const N = 850;
const PET = [0.72, 0.9, 0.6, 0.82, 1, 0.68, 0.78, 0.88, 0.64, 1.15, 0.74, 0.84];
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
}

type Label = { x: number; y: number; text: string; kind: "gold" | "data"; count?: number; width?: number };

const gauss = () => {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** Where a section's text starts, as an x in RTL page terms (mirrored for LTR): the space before it is free. */
function textEdge(selector: string, w: number, ltr: boolean): number | null {
  let l = Infinity, r = -Infinity;
  document.querySelectorAll(selector).forEach((el) => {
    // Inline text: the box of the text itself (a heading with max-width may be narrower than its element).
    const range = document.createRange();
    range.selectNodeContents(el);
    const b = el.matches(".who") ? el.getBoundingClientRect() : range.getBoundingClientRect();
    if (!b.width) return;
    l = Math.min(l, b.left);
    r = Math.max(r, b.right);
  });
  if (l === Infinity) return null;
  return ltr ? w - r : l;
}

const REACH = 1.18; // the longest petal (1.15) plus its drift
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
    const hoverable = matchMedia("(hover: hover)").matches;
    let w = 0, h = 0, dpr = 1;
    let scene: Scene = getScene();
    let bloom = RM ? 1 : 0;
    let t = 0;
    let raf = 0;

    const P: P[] = Array.from({ length: N }, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: 0, vy: 0, tx: 0, ty: 0,
      s: 1, ts: 1, c: ROSE, k: 0.012 + Math.random() * 0.02, a: 0, ta: 1,
      r1: Math.random(), r2: Math.random(), g1: gauss(), g2: gauss(),
    }));
    const mouse = { x: -999, y: -999 };
    const me = { x: 0, y: 0, on: false };
    const mob = () => w < 760;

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
        p.ta = getStage() >= 4 ? 1 : 0;
      });
    }

    function targets() {
      const { s, dir } = live.current;
      const items: Label[] = [];
      if (scene === "hero" || scene === "contact") {
        const m = mob(), contact = scene === "contact";
        let R = Math.min(w, h) * (m ? 0.3 : 0.36) * (contact ? 0.7 : 1);
        let c0 = m ? w * 0.5 : w * 0.28;
        let alpha = 1;
        const edge = m ? null : textEdge(contact ? "#contact .k, #contact h2, #contact .coop, #contact .links a" : "#hero .who, #hero .name", w, dir === "ltr");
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
      setLabels({ scene, items });
    }

    const snap = () => P.forEach((p) => { p.x = p.tx; p.y = p.ty; p.a = p.ta; p.s = p.ts; });
    const draw = () => {
      cx.clearRect(0, 0, w, h);
      for (const p of P) {
        cx.globalAlpha = p.a; cx.fillStyle = p.c;
        cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.283); cx.fill();
      }
      cx.globalAlpha = 1;
    };

    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      targets();
      if (RM) { snap(); draw(); }
    }

    function frame() {
      t += 1;
      if (getStage() >= 4 && scene === "hero" && bloom < 1) { bloom = Math.min(1, bloom + 0.012); targets(); }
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
      cx.clearRect(0, 0, w, h);
      for (const p of P) {
        let tx = p.tx, ty = p.ty;
        if (scene === "work" || scene === "certs") { tx += Math.sin(t * 0.004 + p.r2 * 20) * 30; ty += Math.cos(t * 0.005 + p.r1 * 20) * 30; }
        else { tx += Math.sin(t * 0.02 + p.r1 * 30) * 1.5; ty += Math.cos(t * 0.02 + p.r2 * 30) * 1.5; }
        p.vx += (tx - p.x) * p.k; p.vy += (ty - p.y) * p.k;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 12000) { const f = ((12000 - d2) / 12000) * 2.2, d = Math.sqrt(d2) || 1; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
        p.vx *= 0.86; p.vy *= 0.86; p.x += p.vx; p.y += p.vy;
        p.s += (p.ts - p.s) * 0.06; p.a += (p.ta - p.a) * 0.05;
        cx.globalAlpha = p.a; cx.fillStyle = p.c;
        cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 6.283); cx.fill();
      }
      // The visitor's own gold point (devices with a mouse, after the welcome screen).
      if (!me.on && isReady() && hoverable) { me.on = true; me.x = w / 2; me.y = h / 2; }
      if (me.on && mouse.x > -999) {
        me.x += (mouse.x - me.x) * 0.12; me.y += (mouse.y - me.y) * 0.12;
        const r = 5 + Math.sin(t * 0.08) * 1.2;
        cx.globalAlpha = 0.25; cx.fillStyle = GOLD;
        cx.beginPath(); cx.arc(me.x, me.y, r * 3, 0, 6.283); cx.fill();
        cx.globalAlpha = 1;
        cx.beginPath(); cx.arc(me.x, me.y, r, 0, 6.283); cx.fill();
      }
      cx.globalAlpha = 1;
      raf = document.hidden ? 0 : requestAnimationFrame(frame);
    }

    function burst(x: number, y: number) {
      if (RM) return;
      for (const p of P) {
        const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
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
