// The hero's rose is the site's index: a clear SVG layer over the canvas with one link per petal, laid on the places
// ParticleField computes (src/lib/rose.ts). Nine petals are the nine works (in the works list's order), then the
// gold one is Sana (her menu of petals), and two are the skills and the certificates. Each petal is a wedge of the
// rose (no gaps between them) with an aria-label naming where it leads.
//   Computers (mouse): pointing at a petal lights it (its points grow and glow in its colour, the rest fade to 40%) and
//     shows its name (El Messiri 22 px), its kind and its picture (160×100) beside the rose, in the free space next to
//     the text; a click opens it.
//   Phones (touch): a first touch lights it and writes its line under the rose (picture, name, kind and «افتح ←», a
//     44 px target); a second touch on it, or «افتح ←», opens it; another petal moves the light; a touch outside the
//     rose puts it out. A finger sliding round the rose carries the light from petal to petal (sideways: an up-down
//     slide scrolls the page), and lifting it leaves the last one lit, unopened.
//   Keyboard: Tab comes into the rose (one stop), the arrows go round it, Enter opens, Esc leaves it.
// Once a session, a second after the intro, the petals light one after another (80 ms apart), as if the rose were
// introducing itself; then the hint «كل بتلةٍ باب» shows under it. Reduced motion: no running light, and a lit petal
// only changes colour.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { coverMedia, workById } from "../data/projects";
import { useLang } from "../lib/i18n";
import { goToSection, usePage } from "../lib/page";
import { getRose, PET, petalAngle, PETALS, setRoseFocus, setRosePulse, useRose, type RoseGeom } from "../lib/rose";
import { REVEAL, useReady, useScene, useStage } from "../lib/scene";
import { barBottom } from "../lib/scroller";
import { readStore, writeStore } from "../lib/storage";
import { ROSE_CAPTION } from "./ParticleField";
import { WorkImage } from "./WorkImage";

const INTRO_KEY = "rose-introduced";
const STEP = 80;
const DRAG = 10;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pt = (g: RoseGeom, ang: number, r: number) => `${(g.x + Math.cos(ang) * r).toFixed(1)},${(g.y + Math.sin(ang) * r).toFixed(1)}`;

/** A petal's target: its 30° wedge of the rose, from near the heart to just past its tip. */
function wedge(g: RoseGeom, k: number): string {
  const th = petalAngle(k, g.mirror), a = Math.PI / 12, r0 = g.R * 0.1, r1 = g.R * PET[k] * 1.06 + 10;
  const out = Array.from({ length: 7 }, (_, i) => pt(g, th - a + (2 * a * i) / 6, r1));
  const inn = Array.from({ length: 7 }, (_, i) => pt(g, th + a - (2 * a * i) / 6, r0));
  return `M${out.join("L")}L${inn.join("L")}Z`;
}

/** A petal's own outline (as ParticleField draws it), for the keyboard focus ring. */
function outline(g: RoseGeom, k: number): string {
  const th = petalAngle(k, g.mirror), L = g.R * PET[k], n = 12;
  const side = (sgn: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n, r = L * (0.12 + 0.88 * Math.pow(u, 0.7));
      const wd = (Math.PI / 12) * 0.85 * Math.pow(Math.sin(Math.PI * Math.min(0.97, u * 0.9 + 0.06)), 0.9);
      return pt(g, th + sgn * wd, r);
    });
  return `M${[...side(-1), ...side(1).reverse()].join("L")}Z`;
}

/** The petal under a point (relative to the rose's frame), or null outside the rose. */
function petalAt(g: RoseGeom, x: number, y: number): number | null {
  const dx = x - g.x, dy = y - g.y;
  if (Math.hypot(dx, dy) > g.R * 1.3 + 16) return null;
  let ang = Math.atan2(dy, dx);
  if (g.mirror) ang = Math.PI - ang;
  return (((Math.round((ang + Math.PI / 2) / (Math.PI / 6)) % 12) + 12) % 12);
}

export function RoseIndex() {
  const { s, dir } = useLang();
  const { openWork } = usePage();
  const scene = useScene();
  const stage = useStage();
  const ready = useReady();
  const { geom, focus, pulse } = useRose();
  const on = scene === "hero" && stage >= REVEAL.rose && geom !== null;
  const [hint, setHint] = useState(false);
  const [roving, setRoving] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const lastType = useRef("");
  const touch = useRef<{ k: number; x: number; y: number; drag: boolean; before: number | null } | null>(null);

  // Put the light out when the rose is not the index any more (another section, a resize).
  useEffect(() => {
    if (!on) setRoseFocus(null);
  }, [on]);

  // Once a session, a second after the intro: the petals light one after another, then the hint. Started once and
  // left to run to its end (the rose's place may be measured again meanwhile, as the fonts arrive).
  const hasGeom = geom !== null;
  const started = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (!ready || !hasGeom || started.current) return;
    started.current = true;
    if (readStore("session", INTRO_KEY) === "1" || reducedMotion()) return setHint(true);
    const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    later(1000, () => {
      writeStore("session", INTRO_KEY, "1");
      PETALS.forEach((_, k) => later(k * STEP, () => getRose().focus === null && setRosePulse(k)));
      later(PETALS.length * STEP + 160, () => {
        setRosePulse(null);
        setHint(true);
      });
    });
  }, [ready, hasGeom]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      setRosePulse(null);
    },
    [],
  );

  const open = useCallback(
    (k: number) => {
      const d = PETALS[k].dest;
      setRoseFocus(null);
      if (d.kind === "work") openWork(d.id);
      else if (d.kind === "section") goToSection(d.id, { push: true });
      else dispatchEvent(new Event("sana-menu-open"));
    },
    [openWork],
  );

  // A touch (or click) outside the rose and its line puts the light out.
  useEffect(() => {
    if (focus === null) return;
    const away = (e: Event) => {
      const n = e.target as Node;
      if (!svg.current?.contains(n) && !caption.current?.contains(n)) setRoseFocus(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [focus]);

  if (!on || !geom) return null;
  const g = geom;
  const slotEl = g.frame === "slot" ? document.querySelector<HTMLElement>("#hero .scene-slot") : null;
  if (g.frame === "slot" && !slotEl) return null;

  const label = (k: number) => {
    const d = PETALS[k].dest;
    if (d.kind === "work") return `${s.work.viewerFor}${s.works[d.id as keyof typeof s.works]?.title ?? d.id}`;
    if (d.kind === "section") return `${s.sana.goSection} ${s.nav.links[d.id]}`;
    return s.sana.menu.label;
  };
  const focusPetal = (k: number) =>
    svg.current?.querySelectorAll<SVGAElement>("a[data-petal]")[((k % 12) + 12) % 12]?.focus();

  const onKey = (k: number) => (e: KeyboardEvent) => {
    const next = dir === "rtl" ? ["ArrowLeft", "ArrowDown"] : ["ArrowRight", "ArrowDown"];
    const prev = dir === "rtl" ? ["ArrowRight", "ArrowUp"] : ["ArrowLeft", "ArrowUp"];
    if (next.includes(e.key)) focusPetal(k + 1);
    else if (prev.includes(e.key)) focusPetal(k - 1);
    else if (e.key === "Escape") {
      setRoseFocus(null);
      document.getElementById("hero")?.focus({ preventScroll: true });
    } else if (e.key === " " && PETALS[k].dest.kind === "sana") open(k);
    else return;
    e.preventDefault();
  };
  // The point in the rose's own frame (the screen, or the slot on phones).
  const local = (e: PointerEvent) => {
    const r = slotEl?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };

  const layer = (
    <svg ref={svg} className={`rose-ix ${g.frame}`} data-pulse={pulse ?? undefined}>
      <g role="group" aria-label={s.rose.label}>
        {PETALS.map((_, k) => (
          <a
            key={k}
            href={PETALS[k].dest.kind === "work" ? `#work-${(PETALS[k].dest as { id: string }).id}` : PETALS[k].dest.kind === "section" ? `#${(PETALS[k].dest as { id: string }).id}` : "#hero"}
            data-petal={k}
            role={PETALS[k].dest.kind === "sana" ? "button" : undefined}
            aria-haspopup={PETALS[k].dest.kind === "sana" ? "true" : undefined}
            aria-label={label(k)}
            tabIndex={roving === k ? 0 : -1}
            className={focus === k ? "on" : undefined}
            onClick={(e) => {
              e.preventDefault();
              // Keyboard (detail 0) and mouse open; a touch opens on its second tap (handled on lifting).
              if (e.detail === 0 || lastType.current === "mouse") open(k);
            }}
            onKeyDown={onKey(k)}
            onFocus={() => {
              setRoving(k);
              setRoseFocus(k);
            }}
            onBlur={(e) => {
              if (!(e.relatedTarget as Element | null)?.closest?.("a[data-petal]") && lastType.current !== "touch") setRoseFocus(null);
            }}
            onPointerEnter={(e) => {
              lastType.current = e.pointerType;
              if (e.pointerType === "mouse") setRoseFocus(k);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse" && getRose().focus === k && document.activeElement !== e.currentTarget) setRoseFocus(null);
            }}
            onPointerDown={(e) => {
              lastType.current = e.pointerType;
              if (e.pointerType === "mouse") return;
              const p = local(e);
              touch.current = { k, x: p.x, y: p.y, drag: false, before: getRose().focus };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const t = touch.current;
              if (!t) return;
              const p = local(e);
              if (!t.drag && Math.hypot(p.x - t.x, p.y - t.y) > DRAG) t.drag = true;
              if (t.drag) {
                const k2 = petalAt(g, p.x, p.y);
                if (k2 !== null) setRoseFocus(k2);
              }
            }}
            onPointerUp={() => {
              const t = touch.current;
              touch.current = null;
              if (!t || t.drag) return; // a slide leaves the last petal lit
              if (t.before === t.k) open(t.k);
              else setRoseFocus(t.k);
            }}
            onPointerCancel={() => (touch.current = null)}
          >
            <path className="rx-hit" d={wedge(g, k)} />
            <path className="rx-ring" d={outline(g, k)} />
          </a>
        ))}
      </g>
    </svg>
  );

  if (g.frame === "slot")
    return createPortal(
      <>
        {layer}
        <RoseCaption ref={caption} k={focus} hint={hint} onOpen={open} />
      </>,
      slotEl!,
    );
  return createPortal(
    <>
      {layer}
      {focus !== null && <RosePanel g={g} k={focus} />}
      {focus === null && hint && <RoseHint g={g} />}
    </>,
    document.body,
  );
}

/** What a petal is: its name, its kind, and (a work) its picture. */
function usePetalInfo(k: number) {
  const { s } = useLang();
  const d = PETALS[k].dest;
  if (d.kind === "work") {
    const w = workById(d.id);
    const tx = s.works[d.id as keyof typeof s.works];
    return { name: tx?.title ?? d.id, kind: tx?.label ?? "", media: w ? coverMedia(w) : null };
  }
  if (d.kind === "section") return { name: s.nav.links[d.id], kind: s.rose[d.id], media: null };
  return { name: s.sana.name, kind: s.rose.sana, media: null };
}

/** Computers: beside the rose, in the free space next to the text; else under or over the rose; else across the rose
 * from the lit petal. Always inside the free space, so it never covers the text. */
function RosePanel({ g, k }: { g: RoseGeom; k: number }) {
  const info = usePetalInfo(k);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !g.free) return;
    const pw = el.offsetWidth, ph = el.offsetHeight, reach = g.R * 1.2 + 16;
    const top0 = barBottom() + 8, bottom = innerHeight - 8;
    const clampY = (y: number) => Math.max(top0, Math.min(bottom - ph, y));
    const { lo, hi } = g.free;
    // Beside the rose, toward the text, when there is room for it there.
    const besideX = g.mirror ? g.x - reach - pw : g.x + reach;
    if (besideX >= lo + 8 && besideX + pw <= hi - 8) return setPos({ left: besideX, top: clampY(g.y - ph / 2) });
    // Else under the rose, or over it, where the screen leaves room.
    const left = Math.max(lo + 8, Math.min(hi - 8 - pw, g.x - pw / 2));
    if (g.y + reach - 8 + ph <= bottom) return setPos({ left, top: g.y + reach - 8 });
    if (g.y - reach + 8 - ph >= top0) return setPos({ left, top: g.y - reach + 8 - ph });
    // Otherwise across the rose from the lit petal, still inside the free space.
    const th = petalAngle(k, g.mirror), d = g.R * 0.62;
    const cx = g.x - Math.cos(th) * d, cy = g.y - Math.sin(th) * d;
    setPos({ left: Math.max(lo + 8, Math.min(hi - 8 - pw, cx - pw / 2)), top: clampY(cy - ph / 2) });
  }, [g, k]);
  return (
    <div ref={ref} className="rose-panel" style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }} aria-hidden="true">
      {info.media && (
        <span className="rp-pic">
          <WorkImage media={info.media} alt="" sizes="160px" eager />
        </span>
      )}
      <b className="rp-name">{info.name}</b>
      <span className="rp-kind">{info.kind}</span>
    </div>
  );
}

/** Computers: the hint under the rose, inside the free space. */
function RoseHint({ g }: { g: RoseGeom }) {
  const { s } = useLang();
  const { lo, hi } = g.free ?? { lo: 0, hi: innerWidth };
  const width = Math.min(hi - lo - 16, 340);
  const left = Math.max(lo + 8, Math.min(hi - 8 - width, g.x - width / 2));
  const top = Math.min(innerHeight - 40, g.y + g.R * 1.2 + 14);
  return (
    <p className="rose-hint" style={{ left, top, width }}>
      {s.hero.hint}
    </p>
  );
}

/** Phones: the band under the rose: the lit petal's line, or the hint. */
function RoseCaption({ ref, k, hint, onOpen }: { ref: React.Ref<HTMLDivElement>; k: number | null; hint: boolean; onOpen: (k: number) => void }) {
  const { s } = useLang();
  return (
    <div ref={ref} className="rose-cap" style={{ height: ROSE_CAPTION }}>
      {k !== null ? <CaptionLine k={k} onOpen={onOpen} /> : hint && <p className="rc-hint">{s.hero.hintTouch}</p>}
    </div>
  );
}

function CaptionLine({ k, onOpen }: { k: number; onOpen: (k: number) => void }) {
  const { s } = useLang();
  const info = usePetalInfo(k);
  return (
    <div className="rc-line" role="status">
      {info.media && (
        <span className="rc-pic" aria-hidden="true">
          <WorkImage media={info.media} alt="" sizes="64px" eager />
        </span>
      )}
      <span className="rc-text">
        <b>{info.name}</b>
        <small>{info.kind}</small>
      </span>
      <button type="button" className="rc-open" onClick={() => onOpen(k)}>
        {s.rose.open}
      </button>
    </div>
  );
}

