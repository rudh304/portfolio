// Sana's spark: her living icon (24 px, calm / thinking / answering) and the only way she shows herself. No box.
//   Computer: floats ~28 px above and beside the cursor, following with soft easing (0.08). When the cursor comes
//   within 48 px it stops, grows a little and glows, so it can be clicked. If the cursor rests over text for 2 s,
//   it moves aside to the nearest empty space.
//   Phone (and touch screens): rests at the end of the bottom strip, floating gently up and down.
//   Reduced motion: still, in the corner.
// It writes beside itself, as text on the page (paper, with an ink shadow, no bubble):
//   • a welcome, only while the visitor is in the hero, 2 s after the site has appeared: «هل أعرّفك على أعمالها؟»
//     (gone after 6 s, the first scroll, or leaving the hero)
// On phones these words sit above the spark, or under the top bar, wherever no text or label lies; the welcome
// is simply left out when neither place is free.
//   • the tour: it flies to each section (4 s each) and writes that section's line; any scroll, key or touch stops it
//   • a hint: after 6 s on the rose farms or Rasin in the works list, it flies beside it: «هل أعرّفك على ما يكشفه هذا العمل؟» (twice per
//     session at most, never during the tour, never again once closed)
// Clicking it (or Ctrl/⌘ K, or «اسأل سَنا») opens the conversation (src/components/SanaChat.tsx) beside it.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { openSana, closeSana, setTourStep, sparkPos, useSana, type Point } from "../lib/sana";
import { REVEAL, useScene, useStage } from "../lib/scene";
import { readStore, writeStore } from "../lib/storage";
import { Spark, type SparkState } from "./Spark";

const TOUR = ["hero", "gold", "data", "work", "skills", "certs", "contact"] as const;
const STEP_MS = 4000;
const HINT_WORKS = ["taif-rose", "rasin-center"] as const;
type HintWork = (typeof HINT_WORKS)[number];
const HINT_MAX = 2;
const HINT_COUNT = "sana-hint-count";
const HINT_OFF = "sana-hint-off";
const HELLO_KEY = "sana-hello";
const EASE = 0.08;
const NEAR = 48;
const OFFSET = 28;

type Say = { kind: "hello" | "tour" | "hint"; text: string; work?: HintWork; step?: number } | null;

/** True when visible text lies under the box around a point. */
function textUnder(p: Point, r = 16): boolean {
  const range = document.createRange();
  for (const [dx, dy] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]]) {
    for (const el of document.elementsFromPoint(p.x + dx, p.y + dy)) {
      if (el.closest(".sana-spark, .sana-say, .sana-chat")) continue;
      for (const n of el.childNodes) {
        if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
        range.selectNodeContents(n);
        for (const b of range.getClientRects())
          if (b.width && b.left < p.x + r && b.right > p.x - r && b.top < p.y + r && b.bottom > p.y - r) return true;
      }
    }
  }
  return false;
}

/** The nearest point around `p` with no text under it (searching outward), or null. */
function freeSpot(p: Point): Point | null {
  for (let R = 40; R <= 240; R += 40)
    for (let a = 0; a < 12; a++) {
      const q = { x: p.x + Math.cos((a * Math.PI) / 6) * R, y: p.y + Math.sin((a * Math.PI) / 6) * R };
      if (q.x < 24 || q.y < 80 || q.x > innerWidth - 24 || q.y > innerHeight - 24) continue;
      if (!textUnder(q)) return q;
    }
  return null;
}

/** Beside an element's text, at its reading end (where a sentence can follow), inside the screen. */
function besideText(el: Element | null, rtl: boolean): Point | null {
  if (!el) return null;
  const range = document.createRange();
  range.selectNodeContents(el);
  const b = range.getBoundingClientRect();
  if (!b.width) return null;
  let x = rtl ? b.left - OFFSET : b.right + OFFSET;
  let y = b.top + Math.min(b.height / 2, 40);
  if (x < 40 || x > innerWidth - 40) {
    x = rtl ? b.right - 12 : b.left + 12;
    y = b.bottom + 24;
  }
  return { x: Math.max(24, Math.min(innerWidth - 24, x)), y: Math.max(80, Math.min(innerHeight - 60, y)) };
}

export function SanaSpark() {
  const { s, dir } = useLang();
  const { open, tour, anchor } = useSana();
  const stage = useStage();
  const { scrollTo } = usePage();
  const [state, setState] = useState<SparkState>("calm");
  const [near, setNear] = useState(false);
  const scene = useScene();
  const [say, setSay] = useState<Say>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const sayRef = useRef<HTMLDivElement>(null);
  const cur = useRef<Point>({ x: -100, y: -100 });
  const fixed = useRef<Point | null>(null); // a place to fly to and stay (conversation, tour, hint)
  const hintShown = useRef(Number(readStore("session", HINT_COUNT) ?? 0));
  const shown = stage >= REVEAL.spark;
  const rtl = dir === "rtl";

  const mode = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "still";
    if (matchMedia("(max-width: 760px)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return "dock";
    return "follow";
  };
  const corner = (): Point => {
    const phone = matchMedia("(max-width: 760px)").matches;
    const m = phone ? 30 : 40;
    return { x: rtl ? m : innerWidth - m, y: innerHeight - (phone ? 28 : 40) };
  };

  // Her states come from the conversation (thinking before an answer, then the flash).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const d = (e as CustomEvent<SparkState>).detail;
      setState(d);
      clearTimeout(t);
      if (d === "answering") t = setTimeout(() => setState("calm"), 800);
    };
    addEventListener("sana-spark", on);
    return () => {
      removeEventListener("sana-spark", on);
      clearTimeout(t);
    };
  }, []);

  // The motion: one loop, writing transforms directly (no re-render per frame).
  useEffect(() => {
    const mouse = { x: -1, y: -1, moved: 0 };
    let aside: Point | null = null; // where it stepped to, off the text, until the cursor moves again
    let idleChecked = false;
    let isNear = false;
    let lastD = Infinity;
    let raf = 0;
    cur.current = corner();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.moved = performance.now();
      aside = null;
      idleChecked = false;
    };
    const frame = (now: number) => {
      const m = mode();
      let target: Point;
      if (fixed.current) {
        target = fixed.current;
        if (isNear) setNear((isNear = false));
      }
      else if (m !== "follow" || mouse.x < 0) target = corner();
      else {
        // At rest the spark sits ~40 px from the cursor, so "near" means the cursor moving toward it into 48 px;
        // it lets go once the cursor is 64 px away.
        const d = Math.hypot(mouse.x - cur.current.x, mouse.y - cur.current.y);
        const approaching = now - mouse.moved < 120 && d < lastD - 0.3;
        const close = isNear ? d < NEAR + 16 : d < NEAR && approaching;
        lastD = d;
        if (close !== isNear) setNear((isNear = close));
        if (close) target = cur.current;
        else target = aside ?? { x: mouse.x + (rtl ? -OFFSET : OFFSET), y: mouse.y - OFFSET };
        // The cursor has rested 2 s and the spark is over text: step aside to the nearest empty space.
        if (!close && !idleChecked && now - mouse.moved > 2000) {
          idleChecked = true;
          if (textUnder(cur.current)) aside = freeSpot(cur.current) ?? { ...cur.current };
        }
      }
      const k = m === "still" ? 1 : EASE;
      cur.current = { x: cur.current.x + (target.x - cur.current.x) * k, y: cur.current.y + (target.y - cur.current.y) * k };
      sparkPos.x = cur.current.x;
      sparkPos.y = cur.current.y;
      if (btn.current) btn.current.style.transform = `translate(${cur.current.x - 22}px, ${cur.current.y - 22}px)`;
      const sy = sayRef.current;
      if (sy && !sy.classList.contains("phone")) {
        const w = sy.offsetWidth;
        let x = rtl ? cur.current.x - 20 - w : cur.current.x + 20;
        if (x < 12 || x + w > innerWidth - 12) x = rtl ? cur.current.x + 20 : cur.current.x - 20 - w;
        x = Math.max(12, Math.min(innerWidth - 12 - w, x));
        sy.style.transform = `translate(${x}px, ${Math.max(72, cur.current.y - 14)}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(frame);
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rtl]);

  // The conversation: the spark stops where it is (or at the middle, for Ctrl/⌘ K); once the text is placed, it
  // stands at the start of it (SanaChat tells it where).
  const chatStart = useRef<Point | null>(null);
  useEffect(() => {
    if (open) {
      fixed.current = chatStart.current ?? { ...anchor };
      setSay(null);
    } else {
      chatStart.current = null;
      if (tour === null) fixed.current = null;
    }
  }, [open, anchor, tour]);
  useEffect(() => {
    const on = (e: Event) => {
      if (mode() !== "follow") return;
      chatStart.current = (e as CustomEvent<Point>).detail;
      fixed.current = chatStart.current;
    };
    addEventListener("sana-anchor", on);
    return () => removeEventListener("sana-anchor", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The welcome, once per session: 2 s after the site has appeared, and only while the visitor is in the hero.
  // A scroll first (or leaving the hero) puts it off until they are back there; once shown, the first scroll,
  // 6 s, or leaving the hero takes it away.
  const inHero = scene === "hero";
  useEffect(() => {
    if (!shown || !inHero || readStore("session", HELLO_KEY) === "1") {
      setSay((x) => (x?.kind === "hello" ? null : x));
      return;
    }
    let t2: ReturnType<typeof setTimeout> | undefined;
    const gone = () => setSay((x) => (x?.kind === "hello" ? null : x));
    const t1 = setTimeout(() => {
      writeStore("session", HELLO_KEY, "1");
      setSay((x) => x ?? { kind: "hello", text: s.sana.hello });
      t2 = setTimeout(gone, 6000);
      addEventListener("scroll", gone, { passive: true, once: true });
    }, 2000);
    const early = () => clearTimeout(t1); // scrolled before it came: not now
    addEventListener("scroll", early, { passive: true, once: true });
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      removeEventListener("scroll", early);
      removeEventListener("scroll", gone);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, inHero]);

  // The tour: scroll to the section, then fly beside its title and write its line.
  useEffect(() => {
    if (tour === null) {
      setSay((x) => (x?.kind === "tour" ? null : x));
      if (!open) fixed.current = null;
      return;
    }
    const id = TOUR[tour];
    scrollTo(id);
    const land = setTimeout(() => {
      const title = document.querySelector(id === "hero" ? "#hero .name" : id === "data" ? "#data .big" : `#${id} h2`);
      fixed.current = mode() === "follow" ? besideText(title, rtl) : null;
      setSay({ kind: "tour", text: s.tour.steps[id], step: tour });
    }, 700);
    const next = setTimeout(() => setTourStep(tour + 1 < TOUR.length ? tour + 1 : null), STEP_MS);
    return () => {
      clearTimeout(land);
      clearTimeout(next);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour]);

  // Any scroll, key or touch from the visitor stops the tour (its own scrolling fires none of these).
  const touring = tour !== null;
  useEffect(() => {
    if (!touring) return;
    const stop = () => setTourStep(null);
    const opts = { passive: true } as const;
    addEventListener("wheel", stop, opts);
    addEventListener("touchstart", stop, opts);
    addEventListener("keydown", stop);
    return () => {
      removeEventListener("wheel", stop);
      removeEventListener("touchstart", stop);
      removeEventListener("keydown", stop);
    };
  }, [touring]);

  // The hint: 6 s on the rose farms or Rasin in the works list (hovered, or opened on a phone).
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail as HintWork;
      if (!HINT_WORKS.includes(id) || tour !== null || open || say?.kind === "hint" || document.querySelector("dialog[open]")) return;
      if (hintShown.current >= HINT_MAX || readStore("session", HINT_OFF) === "1") return;
      hintShown.current += 1;
      writeStore("session", HINT_COUNT, String(hintShown.current));
      fixed.current = mode() === "follow" ? besideText(document.querySelector(`[data-work="${id}"] [data-name]`), rtl) : null;
      setSay({ kind: "hint", text: s.sana.hint, work: id });
    };
    addEventListener("sana-dwell", on);
    return () => removeEventListener("sana-dwell", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, open, say?.kind, rtl, s]);

  // A hint leaves with the tour or the conversation, or after a while.
  useEffect(() => {
    if (say?.kind !== "hint") return;
    const id = setTimeout(() => {
      setSay(null);
      fixed.current = null;
    }, 12000);
    return () => clearTimeout(id);
  }, [say]);

  const dropHint = (off: boolean) => {
    if (off) writeStore("session", HINT_OFF, "1");
    setSay(null);
    fixed.current = null;
  };

  const phone = typeof matchMedia !== "undefined" && mode() !== "follow";

  // Phones: above the spark if no text or label lies there, else under the top bar, else (the welcome) nowhere.
  const [place, setPlace] = useState<"low" | "high" | "none">("low");
  useLayoutEffect(() => {
    if (!say || !phone) return;
    const el = sayRef.current;
    if (!el) return;
    el.hidden = false; // measure it where it would be
    const clear = () => {
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      const hit = (b: DOMRect) => b.width > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
      for (const sp of document.querySelectorAll("#labels.on span")) if (hit(sp.getBoundingClientRect())) return false;
      const walker = document.createTreeWalker(document.getElementById("main")!, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode()); ) {
        if (!n.textContent?.trim() || n.parentElement?.closest(".sr-only")) continue;
        range.selectNodeContents(n);
        for (const b of range.getClientRects()) if (hit(b)) return false;
      }
      return true;
    };
    for (const p of ["low", "high"] as const) {
      el.dataset.place = p;
      if (clear()) return setPlace(p);
    }
    setPlace(say.kind === "hello" ? "none" : "low");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say, phone]);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={"sana-spark" + (shown ? "" : " off") + (near ? " near" : "") + (phone ? " dock" : "")}
        onClick={(e) => (open ? closeSana() : openSana({}, e.currentTarget))}
        aria-label={s.query.open}
        aria-expanded={open}
        tabIndex={shown ? 0 : -1}
      >
        <Spark state={state} size={24} />
      </button>
      {say && shown && !open && (
        <div
          ref={sayRef}
          className={phone ? "sana-say phone" : "sana-say"}
          data-place={phone ? place : undefined}
          hidden={phone && place === "none"}
          role="status"
        >
          {say.kind === "hello" ? (
            <button type="button" className="tl" onClick={(e) => { setSay(null); openSana({ q: s.sana.helloQ }, e.currentTarget); }}>
              {say.text}
            </button>
          ) : (
            <p>{say.text}</p>
          )}
          {say.kind === "tour" && (
            <p className="say-links">
              <span className="num">{(say.step ?? 0) + 1}/{TOUR.length}</span> ·{" "}
              <button type="button" className="tl gold" onClick={() => setTourStep(null)}>
                {s.tour.stop}
              </button>
            </p>
          )}
          {say.kind === "hint" && (
            <p className="say-links">
              <button type="button" className="tl gold" onClick={(e) => { const q = s.sana.hintQ[say.work!]; dropHint(false); openSana({ q }, e.currentTarget); }}>
                {s.sana.hintYes}
              </button>{" "}
              ·{" "}
              <button type="button" className="tl" onClick={() => dropHint(true)} aria-label={s.sana.hintClose}>
                ✕
              </button>
            </p>
          )}
        </div>
      )}
    </>
  );
}
