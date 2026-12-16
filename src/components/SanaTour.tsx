// Sana's tour as a caption bar: one fixed strip at the bottom of the screen (above the bottom strip on phones),
// centred, at most 560 px wide, over a soft ink gradient with no edges. Her petal beside the line, and under it
// «3 من 7 · السابق · التالي · إيقاف». The page scrolls each section so the bar never covers its title or opening
// text. Each line stays 2.5 s + 70 ms per character (at least 5 s), and the time stands still while the cursor
// rests on the bar or after a touch on it (a second touch lets it run). Arrow keys move between sections (in
// reading direction), Esc stops; scrolling the page yourself stops it too. Once the visitor has named a role, the
// tour button gives a tour for that role: the hero, that role's works one by one (each marked), and contact.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROJECTS } from "../agent/knowledge";
import { roleById } from "../agent/roles";
import { filterWorks, highlight, oneLine } from "../agent/tools";
import { useLang } from "../lib/i18n";
import { setTourStep, useSana } from "../lib/sana";
import { pinScene, type Scene } from "../lib/scene";
import { scrollToY } from "../lib/scroller";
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

/** One stop: what to go to, what must stay readable, what Sana says. */
type Stop = { key: string; target: string; read: string; text: string; mark?: boolean };

const TOP_BAR = 72;
const GAP = 16;
const duration = (text: string) => Math.max(5000, 2500 + 70 * text.length);

export function SanaTour() {
  const { s, dir, lang } = useLang();
  const { tour, tourRole } = useSana();
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false); // touched: the time stands still until touched again
  const capRef = useRef<HTMLDivElement>(null);
  const paused = hovered || held;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [touch] = useState(() => matchMedia("(hover: none), (max-width: 760px)").matches);

  const role = roleById(tourRole);
  const stops: Stop[] = role
    ? [
        { key: "hero", target: "#hero", read: TOUR_READ.hero, text: s.tour.mineHero.replace("{role}", role.name[lang]) },
        ...role.works.map((id) => ({
          key: `work:${id}`,
          target: `[data-work="${id}"]`,
          read: `[data-work="${id}"]`,
          text: `${s.works[id as keyof typeof s.works]?.title ?? id}: ${oneLine(PROJECTS.find((p) => p.id === id)!.summary[lang])}`,
          mark: true,
        })),
        { key: "contact", target: "#contact", read: TOUR_READ.contact, text: s.tour.steps.contact },
      ]
    : TOUR.map((id) => ({ key: id, target: `#${id}`, read: TOUR_READ[id], text: id === "work" && touch ? s.tour.workTouch : s.tour.steps[id] }));

  const step = Math.min(tour ?? 0, stops.length - 1);
  const stop = stops[step];
  const text = stop.text;
  const go = (d: 1 | -1) => {
    const n = step + d;
    if (n < 0) return;
    setTourStep(n < stops.length ? n : null);
  };

  // A role's tour shows all the works, so each of its works is in the list.
  useEffect(() => {
    if (tour !== null && role) filterWorks(null);
  }, [tour === null, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new stop: let go of a touch-pause, then scroll so the bar stays clear of its title and opening text.
  useLayoutEffect(() => {
    if (tour === null) return;
    setHeld(false);
    const sec = document.querySelector(stop.target);
    const cap = capRef.current?.getBoundingClientRect();
    if (!sec || !cap) return;
    const read = [...document.querySelectorAll(stop.read)].map((el) => el.getBoundingClientRect()).filter((b) => b.height > 0);
    const top = Math.min(...read.map((b) => b.top)) + scrollY;
    const bottom = Math.max(...read.map((b) => b.bottom)) + scrollY;
    let y = stop.key === "hero" ? 0 : sec.getBoundingClientRect().top + scrollY - TOP_BAR - (stop.mark ? 24 : 0);
    if (bottom - y > cap.top - GAP) y = bottom - (cap.top - GAP); // lower the page until the text clears the bar
    if (top - y < TOP_BAR + 8) y = top - TOP_BAR - 8; // but never hide the title under the top bar
    y = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, y));
    const section = sec.closest<HTMLElement>("[data-s]")?.dataset.s ?? null;
    if (section) pinScene(section as Scene);
    scrollToY(() => y, section);
    if (stop.mark) setTimeout(() => highlight(sec), 500);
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
        setTourStep(tour + 1 < stops.length ? tour + 1 : null);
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
          <span className="num">{step + 1}</span> {s.tour.of} <span className="num">{stops.length}</span>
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
