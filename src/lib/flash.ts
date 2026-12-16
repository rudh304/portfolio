// Sana's flash: the light her name means, seen without any interaction. Her petal in the hero and her floating spark
// (the "beacon" petals, Petal.tsx) flash together:
//   beat  → every 5–7 s (at random): the gold heart swells (scale 1 → 1.6), the teal halo glows (0.45 → 1) and a thin
//           ray of light (~40 px, teal to clear) shines out of the petal and fades; 450 ms. Also with every answer.
//   first → the first beat after the intro: stronger and longer (700 ms), so the visitor turns to it
//   small → each ✓ step of a task
//   big   → a task done: the petal glows, and a line of light crosses the brief as it opens (BriefDialog.tsx)
// The periodic beat waits while the visitor types and while a task runs (it has its own flashes), and stops while the
// tab is hidden. Only transform and opacity move (.petal.fl in index.css); with reduced motion the heart only
// changes colour for a moment, with no movement.

import { useEffect } from "react";
import { useReady } from "./scene";
import { taskRunning } from "./tasks";

export type FlashKind = "beat" | "first" | "small" | "big";

const DURATION: Record<FlashKind, number> = { beat: 450, first: 700, small: 300, big: 700 };
const KINDS = Object.keys(DURATION).map((k) => `fl-${k}`);
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/** Flashes one petal (its <svg>), restarting the flash if one is under way. */
export function flashEl(el: Element | null | undefined, kind: FlashKind) {
  if (!el) return;
  clearTimeout(timers.get(el));
  el.classList.remove("fl", ...KINDS);
  void (el as SVGElement).getBoundingClientRect(); // restart the animation
  el.classList.add("fl", `fl-${kind}`);
  timers.set(
    el,
    setTimeout(() => el.classList.remove("fl", ...KINDS), DURATION[kind]),
  );
}

/** Flashes every beacon petal on the page. */
export const flash = (kind: FlashKind) => dispatchEvent(new CustomEvent<FlashKind>("sana-flash", { detail: kind }));

const typing = () => !!(document.activeElement as HTMLElement | null)?.closest?.("input, textarea, [contenteditable]");
const gap = () => 5000 + Math.random() * 2000;

/** The periodic beat, from the end of the intro on (called once, by App). */
export function useSanaBeat() {
  const ready = useReady();
  useEffect(() => {
    if (!ready) return;
    let first = true;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (document.hidden) return; // visibilitychange starts it again
      if (!typing() && !taskRunning()) {
        flash(first ? "first" : "beat");
        first = false;
      }
      t = setTimeout(tick, gap());
    };
    const onVisible = () => {
      clearTimeout(t);
      if (!document.hidden) t = setTimeout(tick, first ? 1200 : gap());
    };
    t = setTimeout(tick, 1200);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready]);
}
