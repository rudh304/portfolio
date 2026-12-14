// Feeds the local visit store: sections seen, seconds per section and per work category, interaction pulse.
// Category time comes from the work open in the viewer, or else the work card nearest the middle of the screen.

import { useEffect, useRef } from "react";
import { workById } from "../data/projects";
import { useActiveSection } from "./activeSection";
import { usePage } from "./page";
import { visit } from "./visit";

function categoryInView(): string | null {
  const mid = innerHeight / 2;
  let best: { d: number; id: string } | null = null;
  for (const el of document.querySelectorAll<HTMLElement>('#work [data-inspect^="work:"], #work figure[data-inspect]')) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const d = Math.abs((r.top + r.bottom) / 2 - mid);
    if (!best || d < best.d) best = { d, id: el.dataset.inspect!.slice(5) };
  }
  return best ? (workById(best.id)?.categories[0] ?? null) : null;
}

export function useVisitTracker() {
  const { id: section } = useActiveSection();
  const { viewing } = usePage();
  const live = useRef({ section, viewing });
  live.current = { section, viewing };

  useEffect(() => {
    if (section) visit.sawSection(section);
  }, [section]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const { section: s, viewing: v } = live.current;
      const cat = v ? (workById(v.id)?.categories[0] ?? null) : s === "work" ? categoryInView() : null;
      visit.tick(v ? "work" : s, cat);
    }, 1000);

    let lastScroll = 0;
    const onAct = () => visit.interacted();
    const onScroll = () => {
      const now = performance.now();
      if (now - lastScroll > 600) {
        lastScroll = now;
        visit.interacted();
      }
    };
    addEventListener("pointerdown", onAct);
    addEventListener("keydown", onAct);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearInterval(timer);
      removeEventListener("pointerdown", onAct);
      removeEventListener("keydown", onAct);
      removeEventListener("scroll", onScroll);
    };
  }, []);
}
