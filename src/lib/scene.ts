// Which section is on screen ("scene"), shared by the particle field and the navigation.
// Sections opt in with data-s="<scene>"; when one is ≥45% visible it becomes the scene and gets the
// class "in" (which plays its entrance, see .rv in index.css). Also holds the intro's progress (src/components/
// Intro.tsx): once its code has gone, `stage` walks through REVEAL, showing the site part by part, and `ready`
// once all of it is shown. Returning visitors this session and reduced motion start at the end.

import { useEffect, useSyncExternalStore } from "react";
import { readStore } from "./storage";

export type Scene = "hero" | "gold" | "data" | "work" | "skills" | "certs" | "contact";

/** The order the site appears in after the intro (stage numbers). */
export const REVEAL = { rose: 1, name: 2, lines: 3, stats: 4, bars: 5, spark: 6 } as const;
export const STAGES = 6;
export const INTRO_KEY = "intro-seen";

let scene: Scene = "hero";
const skipIntro =
  readStore("session", INTRO_KEY) === "1" || (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
let stage = skipIntro ? STAGES : 0;
let ready = skipIntro;
if (ready) document.body.classList.add("ready");
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getScene = () => scene;
export const isReady = () => ready;
export const getStage = () => stage;

/** A line of the intro is typed: reveal what it describes (never goes back). */
export function setStage(n: number) {
  if (n <= stage) return;
  stage = Math.min(STAGES, n);
  emit();
}
export const subscribeScene = subscribe;

export function setReady() {
  if (ready) return;
  ready = true;
  stage = STAGES;
  document.body.classList.add("ready");
  emit();
}

export const useScene = () => useSyncExternalStore(subscribe, getScene);
export const useReady = () => useSyncExternalStore(subscribe, isReady);
export const useStage = () => useSyncExternalStore(subscribe, getStage);

/** Observes every [data-s] section once the page is mounted. */
export function useSceneObserver() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.add("in");
          const s = el.dataset.s as Scene | undefined;
          if (s && s !== scene) {
            scene = s;
            emit();
          }
        }
      },
      { threshold: 0.45 },
    );
    // Tall sections (the works rail on a phone) may never reach 45%: a lower bar for their entrance.
    const enter = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    document.querySelectorAll<HTMLElement>("[data-s]").forEach((el) => {
      io.observe(el);
      enter.observe(el);
    });
    return () => {
      io.disconnect();
      enter.disconnect();
    };
  }, []);
}
