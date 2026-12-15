// Sana's tour as a caption bar: one fixed strip at the bottom of the screen (above the bottom strip on phones),
// centred, at most 560 px wide, over a soft ink gradient with no edges. Her petal beside the line, and under it
// «3 من 7 · السابق · التالي · إيقاف». The page scrolls each section so the bar never covers its title or opening
// text. Each line stays 2.5 s + 70 ms per character (at least 5 s), and the time stands still while the cursor
// rests on the bar or after a touch on it (a second touch lets it run). Arrow keys move between sections (in
// reading direction), Esc stops; scrolling the page yourself stops it too.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { setTourStep, useSana } from "../lib/sana";
import { Petal } from "./Petal";

export const TOUR = ["hero", "gold", "data", "work", "skills", "certs", "contact"] as const;

/** Each section's title and opening text: the bar must never cover them. */
export const TOUR_READ: Record<(typeof TOUR)[number], string> = {
  hero: "#hero .name, #hero .tag, #hero .sub",
  gold: "#gold .k, #gold h2, #gold .lead",
  data: "#data .k, #data .big, #data .lead, #data .note",
  work: "#work .k, #work h2, #work .w-filters",
  skills: "#skills .k, #skills h2",
  certs: "#certs .k, #certs h2",
  contact: "#contact .k, #contact h2, #contact .coop",
};

const TOP_BAR = 72;
const GAP = 16;
const duration = (text: string) => Math.max(5000, 2500 + 70 * text.length);

export function SanaTour() {
  const { s, dir } = useLang();
  const { tour } = useSana();
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false); // touched: the time stands still until touched again
  const capRef = useRef<HTMLDivElement>(null);
  const paused = hovered || held;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [touch] = useState(() => matchMedia("(hover: none), (max-width: 760px)").matches);

  const step = tour ?? 0;
  const id = TOUR[step];
  const text = id === "work" && touch ? s.tour.workTouch : s.tour.steps[id];
  const go = (d: 1 | -1) => {
    const n = step + d;
    if (n < 0) return;
    setTourStep(n < TOUR.length ? n : null);
  };

  // A new section: let go of a touch-pause, then scroll so the bar stays clear of its title and opening text.
  useLayoutEffect(() => {
    if (tour === null) return;
    setHeld(false);
    const sec = document.getElementById(id);
    const cap = capRef.current?.getBoundingClientRect();
    if (!sec || !cap) return;
    const read = [...document.querySelectorAll(TOUR_READ[id])].map((el) => el.getBoundingClientRect()).filter((b) => b.height > 0);
    const top = Math.min(...read.map((b) => b.top)) + scrollY;
    const bottom = Math.max(...read.map((b) => b.bottom)) + scrollY;
    let y = id === "hero" ? 0 : sec.getBoundingClientRect().top + scrollY - TOP_BAR;
    if (bottom - y > cap.top - GAP) y = bottom - (cap.top - GAP); // lower the page until the text clears the bar
    if (top - y < TOP_BAR + 8) y = top - TOP_BAR - 8; // but never hide the title under the top bar
    y = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, y));
    scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour, text]);

  // The time for this line; it stands still while paused.
  useEffect(() => {
    if (tour === null) return;
    let left = duration(text);
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      if (!pausedRef.current) left -= now - last;
      last = now;
      if (left <= 0) {
        clearInterval(t);
        setTourStep(tour + 1 < TOUR.length ? tour + 1 : null);
      }
    }, 100);
    return () => clearInterval(t);
  }, [tour, text]);

  // Keys: arrows in reading direction, Esc stops. Scrolling the page yourself stops the tour.
  const touring = tour !== null;
  useEffect(() => {
    if (!touring) return;
    const nextKey = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const prevKey = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea, [contenteditable]")) return;
      if (e.key === "Escape") setTourStep(null);
      else if (e.key === nextKey || e.key === prevKey) {
        e.preventDefault();
        go(e.key === nextKey ? 1 : -1);
      }
    };
    const stop = (e: Event) => {
      if (!capRef.current?.contains(e.target as Node)) setTourStep(null);
    };
    const opts = { passive: true } as const;
    addEventListener("keydown", onKey);
    addEventListener("wheel", stop, opts);
    addEventListener("touchmove", stop, opts);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("wheel", stop);
      removeEventListener("touchmove", stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [touring, dir, step]);

  if (tour === null) return null;

  return (
    <div
      ref={capRef}
      className="tour-cap"
      role="region"
      aria-label={s.tour.label}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={(e) => {
        if (!(e.target as HTMLElement).closest("button")) setHeld((h) => !h);
      }}
    >
      <Petal size={24} />
      <div className="tc-body">
        <p className="tc-text" aria-live="polite">
          {text}
        </p>
        <p className="tc-nav">
          <span className="num">{step + 1}</span> {s.tour.of} <span className="num">{TOUR.length}</span>
          {paused && ` · ${s.tour.paused}`}
          {" · "}
          <button type="button" className="tl" onClick={() => go(-1)} disabled={step === 0}>
            {s.tour.prev}
          </button>
          {" · "}
          <button type="button" className="tl" onClick={() => go(1)}>
            {s.tour.next}
          </button>
          {" · "}
          <button type="button" className="tl gold" onClick={() => setTourStep(null)}>
            {s.tour.stop}
          </button>
        </p>
      </div>
    </div>
  );
}
