import { useEffect, useState } from "react";

export const prefersReducedMotion = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 0 → 1 over `duration` ms once `run` is true (instantly 1 when `run` is "done"). */
export function useProgress(run: boolean | "done", duration: number) {
  const [p, setP] = useState(run === "done" ? 1 : 0);
  useEffect(() => {
    if (run === "done") return setP(1);
    if (!run) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      setP(k);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, duration]);
  return p;
}

export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
