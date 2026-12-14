import { useEffect, useState } from "react";
import { SECTIONS } from "../agent/knowledge";

export const SECTION_IDS = SECTIONS.map((s) => s.id);

/** The section crossing the reading line (40% down the viewport) and how far through it the reader is (0–1). */
export function useActiveSection() {
  const [state, setState] = useState<{ id: string | null; progress: number }>({ id: null, progress: 0 });

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      let id: string | null = null;
      let progress = 0;
      for (const sid of SECTION_IDS) {
        const el = document.getElementById(sid);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= line) {
          id = sid;
          progress = Math.min(1, Math.max(0, (line - r.top) / r.height));
        }
      }
      // At the very bottom, the last section counts as fully read.
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
        id = SECTION_IDS[SECTION_IDS.length - 1];
        progress = 1;
      }
      setState((s) => (s.id === id && Math.abs(s.progress - progress) < 0.01 ? s : { id, progress }));
    };
    const onScroll = () => !raf && (raf = requestAnimationFrame(measure));
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return state;
}
