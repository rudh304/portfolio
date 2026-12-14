// Which section is on screen ("scene"), shared by the particle field and the navigation.
// Sections opt in with data-s="<scene>"; when one is ≥45% visible it becomes the scene and gets the
// class "in" (which plays its entrance, see .rv in index.css). Also holds `ready`: false until the
// welcome screen is over, so nothing in the page moves before it ends.

import { useEffect, useSyncExternalStore } from "react";

export type Scene = "hero" | "gold" | "data" | "work" | "skills" | "certs" | "contact";

let scene: Scene = "hero";
let ready = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getScene = () => scene;
export const isReady = () => ready;
export const subscribeScene = subscribe;

export function setReady() {
  if (ready) return;
  ready = true;
  document.body.classList.add("ready");
  emit();
}

export const useScene = () => useSyncExternalStore(subscribe, getScene);
export const useReady = () => useSyncExternalStore(subscribe, isReady);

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
