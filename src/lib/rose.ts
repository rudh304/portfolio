// The rose as the site's index (src/components/RoseIndex.tsx): where the hero's rose is (written by ParticleField each
// time it lays the rose out), which petal is lit (pointed at, touched, focused) and the quick light that runs round
// the petals once a session to show the rose can be used. ParticleField reads them to light that petal's points.
// Petal k sits at -90° + k·30° (k = 0 at the top, going round), mirrored in English as the whole scene is.

import { useSyncExternalStore } from "react";
import { WORKS } from "../data/projects";

/** Each petal's length, as a share of the rose's radius (petal 9, the gold one, is the longest). */
export const PET = [0.72, 0.9, 0.6, 0.82, 1, 0.68, 0.78, 0.88, 0.64, 1.15, 0.74, 0.84];
/** The longest petal plus its drift. */
export const REACH = 1.18;
/** The gold petal: Sana's. */
export const SANA_PETAL = 9;

export interface RoseGeom {
  /** "fixed": centre in screen pixels (computers); "slot": centre in pixels inside the hero's .scene-slot (phones). */
  frame: "fixed" | "slot";
  x: number;
  y: number;
  R: number;
  mirror: boolean; // English: the scene is mirrored
  /** Computers: the screen's free band beside the text (x from lo to hi), where nothing may cover the text. */
  free?: { lo: number; hi: number };
}

type State = { geom: RoseGeom | null; focus: number | null; pulse: number | null };
let state: State = { geom: null, focus: null, pulse: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const getRose = () => state;
export const subscribeRose = subscribe;
export const useRose = () => useSyncExternalStore(subscribe, () => state);

export function setRoseGeom(geom: RoseGeom | null) {
  const g = state.geom;
  if (g === geom) return;
  if (g && geom && g.frame === geom.frame && g.x === geom.x && g.y === geom.y && g.R === geom.R && g.mirror === geom.mirror && g.free?.lo === geom.free?.lo && g.free?.hi === geom.free?.hi) return;
  set({ geom });
}
/** The lit petal (its points grow and glow, the others fade to 40%), or none. */
export const setRoseFocus = (focus: number | null) => state.focus !== focus && set({ focus });
/** The introduction's quick light on one petal (the others stay as they are). */
export const setRosePulse = (pulse: number | null) => state.pulse !== pulse && set({ pulse });

/** A petal's direction on screen, in radians. */
export const petalAngle = (k: number, mirror: boolean) => {
  const th = -Math.PI / 2 + (k * Math.PI) / 6;
  return mirror ? Math.PI - th : th;
};

/** Where each petal leads: the nine works in the order of the works list, then Sana (the gold petal), the skills and
 * the certificates. Its colour is the one its points glow with when lit. */
export type PetalDest = { kind: "work"; id: string } | { kind: "section"; id: "skills" | "certs" } | { kind: "sana" };
const WORK_PETALS = WORKS.slice(0, SANA_PETAL);
export const PETALS: { dest: PetalDest; color: string }[] = PET.map((_, k) =>
  k === SANA_PETAL
    ? { dest: { kind: "sana" }, color: "#E2B04A" }
    : k < SANA_PETAL
      ? { dest: { kind: "work", id: WORK_PETALS[k].id }, color: WORK_PETALS[k].hue }
      : k === SANA_PETAL + 1
        ? { dest: { kind: "section", id: "skills" }, color: "#00B3A4" }
        : { dest: { kind: "section", id: "certs" }, color: "#F6F2E9" },
);
