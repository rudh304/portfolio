// Which section is on screen ("scene"), shared by the particle field and the navigation.
// Sections opt in with data-s="<scene>". The scene is the last section whose top is above 40% of the screen
// height (checked on scroll, in requestAnimationFrame), so sections taller than the screen count correctly; the
// top and bottom bars and the particle field all read it. A section gets the class "in" (its entrance, .rv in
// index.css) once 12% of it is visible. Also holds the intro's progress (src/components/
// Intro.tsx): once its code has gone, `stage` walks through REVEAL, showing the site part by part, and `ready`
// once all of it is shown. Returning visitors this session, reduced motion and a shared brief link start at the end.

import { useEffect, useSyncExternalStore } from "react";
import { readStore } from "./storage";

export type Scene = "hero" | "gold" | "data" | "work" | "skills" | "certs" | "contact";

/** The order the site appears in after the intro (stage numbers). */
export const REVEAL = { rose: 1, name: 2, lines: 3, stats: 4, bars: 5, spark: 6 } as const;
export const STAGES = 6;
export const INTRO_KEY = "intro-seen";

let scene: Scene = "hero";
const skipIntro =
  readStore("session", INTRO_KEY) === "1" ||
  (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) ||
  (typeof location !== "undefined" && /^#brief-/.test(location.hash)); // a shared brief opens at once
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

/** Follows the scroll once the page is mounted: the current scene, and each section's entrance. */
export function useSceneObserver() {
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-s]")];
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      let current = sections[0];
      for (const el of sections) if (el.getBoundingClientRect().top <= line) current = el;
      const s = current?.dataset.s as Scene | undefined;
      if (s && s !== scene) {
        scene = s;
        emit();
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    const enter = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    sections.forEach((el) => enter.observe(el));
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      enter.disconnect();
    };
  }, []);
}
