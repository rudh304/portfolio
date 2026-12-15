// The floating «اسأل سَنا» button, in the corner opposite the text (inset-inline-end); on phones it sits at the end
// of the bottom strip so it never covers text. Hidden while Sana's box in the hero is on screen, while the panel is
// open, during the intro, and (on wider screens) whenever text lies under it once scrolling stops. Its bubbles:
//   • the tour: Sana scrolls the page section by section (4 s each) with a short line per section; «إيقاف», or any
//     scroll, key or touch from the visitor, stops it
//   • a hint: after 6 s on the rose farms or Rasin card, «تبي أعرّفك على اكتشاف هذا العمل؟» (twice per session at
//     most, never during the tour, never again once closed)

import { useEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { openSana, setTourStep, useSana } from "../lib/sana";
import { REVEAL, useScene, useStage } from "../lib/scene";
import { readStore, writeStore } from "../lib/storage";
import { Spark } from "./Spark";

const TOUR = ["hero", "gold", "data", "work", "skills", "certs", "contact"] as const;
const STEP_MS = 4000;
const HINT_WORKS = ["taif-rose", "rasin-center"] as const;
type HintWork = (typeof HINT_WORKS)[number];
const HINT_MS = 6000;
const HINT_MAX = 2;
const HINT_COUNT = "sana-hint-count";
const HINT_OFF = "sana-hint-off";

/** True when visible text lies under the rectangle (sampled with elementsFromPoint). */
function textUnder(f: DOMRect): boolean {
  const els = new Set<Element>();
  for (const x of [f.left + 4, (f.left + f.right) / 2, f.right - 4])
    for (const y of [f.top + 4, (f.top + f.bottom) / 2, f.bottom - 4])
      for (const el of document.elementsFromPoint(x, y)) if (!el.closest(".fab-wrap")) els.add(el);
  const range = document.createRange();
  for (const el of els) {
    for (const n of el.childNodes) {
      if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) continue;
      const st = getComputedStyle(el);
      if (st.visibility === "hidden" || Number(st.opacity) === 0) continue;
      range.selectNodeContents(n);
      for (const b of range.getClientRects()) if (b.width && b.right > f.left && b.left < f.right && b.bottom > f.top && b.top < f.bottom) return true;
    }
  }
  return false;
}

export function SanaFab() {
  const { s } = useLang();
  const { open, tour } = useSana();
  const stage = useStage();
  const scene = useScene();
  const { scrollTo } = usePage();
  const [boxOnScreen, setBoxOnScreen] = useState(false);
  const [hint, setHint] = useState<HintWork | null>(null);
  const [overText, setOverText] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const shown = useRef(Number(readStore("session", HINT_COUNT) ?? 0));

  // Hidden while Sana's box in the hero is visible.
  useEffect(() => {
    const box = document.querySelector(".ask");
    if (!box) return;
    const io = new IntersectionObserver(([e]) => setBoxOnScreen(e.isIntersecting), { threshold: 0.15 });
    io.observe(box);
    return () => io.disconnect();
  }, []);

  // Never over text: once scrolling (the page or the works rail) stops, step aside if text is under the button.
  // Phones skip this: there the button sits on the bottom strip.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      const fab = fabRef.current;
      if (!fab || matchMedia("(max-width: 760px)").matches) return setOverText(false);
      setOverText(textUnder(fab.getBoundingClientRect()));
    };
    const later = () => {
      clearTimeout(t);
      t = setTimeout(check, 120);
    };
    document.addEventListener("scroll", later, { passive: true, capture: true });
    addEventListener("resize", later);
    later();
    return () => {
      clearTimeout(t);
      document.removeEventListener("scroll", later, { capture: true });
      removeEventListener("resize", later);
    };
  }, []);

  // The tour: one section every 4 s.
  useEffect(() => {
    if (tour === null) return;
    scrollTo(TOUR[tour]);
    const id = setTimeout(() => setTourStep(tour + 1 < TOUR.length ? tour + 1 : null), STEP_MS);
    return () => clearTimeout(id);
  }, [tour, scrollTo]);

  // Any scroll, key or touch from the visitor stops it (the tour's own scrolling fires none of these).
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

  // The hint: a card (rose farms, Rasin) mostly on screen for 6 s.
  useEffect(() => {
    if (scene !== "work" || touring || open || hint) return;
    if (shown.current >= HINT_MAX || readStore("session", HINT_OFF) === "1") return;
    const timers = new Map<HintWork, ReturnType<typeof setTimeout>>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target.getAttribute("aria-labelledby") ?? "").replace("card-", "") as HintWork;
          clearTimeout(timers.get(id));
          if (e.isIntersecting)
            timers.set(id, setTimeout(() => {
              if (document.querySelector("dialog[open]")) return;
              shown.current += 1;
              writeStore("session", HINT_COUNT, String(shown.current));
              setHint(id);
            }, HINT_MS));
        }
      },
      { threshold: 0.6 },
    );
    HINT_WORKS.forEach((id) => {
      const card = document.querySelector(`[aria-labelledby="card-${id}"]`);
      if (card) io.observe(card);
    });
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [scene, touring, open, hint]);

  // The hint goes away with the tour, the panel, or after a while.
  useEffect(() => {
    if (!hint) return;
    if (touring || open) return setHint(null);
    const id = setTimeout(() => setHint(null), 12000);
    return () => clearTimeout(id);
  }, [hint, touring, open]);

  const hidden = open || boxOnScreen || overText || stage < REVEAL.spark;

  return (
    <div className="fab-wrap">
      {touring && (
        <div className="fab-bubble" role="status" aria-label={s.tour.label}>
          <p>
            <Spark size={14} /> {s.tour.steps[TOUR[tour]]}
          </p>
          <div className="fb-row">
            <small className="num">
              {tour + 1}/{TOUR.length}
            </small>
            <button type="button" onClick={() => setTourStep(null)}>
              {s.tour.stop}
            </button>
          </div>
        </div>
      )}
      {hint && !touring && (
        <div className="fab-bubble" role="status">
          <p>
            <Spark size={14} /> {s.sana.hint}
          </p>
          <div className="fb-row">
            <button
              type="button"
              className="yes"
              onClick={(e) => {
                setHint(null);
                openSana({ q: s.sana.hintQ[hint] }, e.currentTarget);
              }}
            >
              {s.sana.hintYes}
            </button>
            <button
              type="button"
              aria-label={s.sana.hintClose}
              onClick={() => {
                writeStore("session", HINT_OFF, "1");
                setHint(null);
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}
      <button
        ref={fabRef}
        type="button"
        className={hidden ? "fab off" : "fab"}
        onClick={(e) => openSana({}, e.currentTarget)}
        aria-label={s.query.open}
        aria-controls="sana-panel"
        aria-expanded={open}
      >
        <Spark size={20} />
        <span className="fab-label" aria-hidden="true">
          {s.query.open}
        </span>
      </button>
    </div>
  );
}
