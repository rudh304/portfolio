// Which section is on screen ("scene"), shared by the particle field and the navigation.
// Sections opt in with data-s="<scene>". One rule: the scene is the last section whose top is above 40% of the
// visible screen (visualViewport where there is one, for iOS), checked on scroll in requestAnimationFrame, so
// sections taller than the screen count correctly; the top and bottom bars and the particle field all read it.
// While the page scrolls itself to a section (src/lib/scroller.ts), that section stays the scene until it arrives.
// The same pass writes how far along the sections the page is (--nav-p, 0 to 1, continuous) for the bars' progress
// line, and keeps the address on the current section (replaced, never pushed, while the visitor scrolls). A section gets the class "in" (its entrance, .rv in
// index.css) once 12% of it is visible. Also holds the intro's progress (src/components/
// Intro.tsx): once its code has gone, `stage` walks through REVEAL, showing the site part by part, and `ready`
// once all of it is shown. Returning visitors this session, reduced motion and a shared brief link start at the end.

import { useEffect, useSyncExternalStore } from "react";
import { onScrollEnd, pinnedScene } from "./scroller";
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
  // A shared brief, a section or a work opens at once.
  (typeof location !== "undefined" && /^#(brief-|work-|gold$|data$|work$|skills$|certs$|contact$)/.test(location.hash));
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

/** The page is going to a section by itself: it is the scene from now on (scroller.ts holds it until arrival). */
export function pinScene(s: Scene) {
  if (s === scene) return;
  scene = s;
  emit();
}

export const useScene = () => useSyncExternalStore(subscribe, getScene);
export const useReady = () => useSyncExternalStore(subscribe, isReady);
export const useStage = () => useSyncExternalStore(subscribe, getStage);

/** Follows the scroll once the page is mounted: the current scene, and each section's entrance. */
export function useSceneObserver() {
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-s]")];
    const root = document.documentElement;
    const vv = window.visualViewport;
    let raf = 0;
    let lastP = -1;
    const measure = () => {
      raf = 0;
      const line = (vv ? vv.offsetTop + vv.height : innerHeight) * 0.4;
      const tops = sections.map((el) => el.getBoundingClientRect().top);
      let i = 0;
      tops.forEach((t, k) => t <= line && (i = k));
      // How far along: whole sections passed, plus the part of the current one above the line.
      const next = tops[i + 1];
      const part = next === undefined ? 0 : Math.max(0, Math.min(1, (line - tops[i]) / (next - tops[i])));
      const p = sections.length > 1 ? Math.min(1, (i + part) / (sections.length - 1)) : 0;
      if (Math.abs(p - lastP) > 0.0005) {
        root.style.setProperty("--nav-p", p.toFixed(4));
        lastP = p;
      }
      const s = (pinnedScene() as Scene | null) ?? (sections[i]?.dataset.s as Scene | undefined);
      if (s && s !== scene) {
        scene = s;
        emit();
      }
      // The address follows the visitor's own scrolling (only over a section's address, never a dialog's).
      if (s && ready && !pinnedScene() && /^(#(hero|gold|data|work|skills|certs|contact))?$/.test(location.hash)) {
        const want = s === "hero" ? "" : `#${s}`;
        if (location.hash !== want) history.replaceState(history.state, "", want || location.pathname + location.search);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    const offEnd = onScrollEnd(onScroll);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    vv?.addEventListener("resize", onScroll, { passive: true });
    vv?.addEventListener("scroll", onScroll, { passive: true });
    const enter = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    sections.forEach((el) => enter.observe(el));
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      vv?.removeEventListener("resize", onScroll);
      vv?.removeEventListener("scroll", onScroll);
      offEnd();
      cancelAnimationFrame(raf);
      enter.disconnect();
    };
  }, []);
}
