// Sana's shared state, outside React so every entry point reaches the same floating conversation: her spark,
// «المحادثة كاملة» in the hero, and Ctrl/⌘ K or "/" when her place in the hero is off screen all call openSana(). The conversation opens beside the spark, where it stopped;
// with Ctrl/⌘ K the spark first moves to the middle of the screen. Also the tour (which step, or null, and for
// which role), her menu of petals around the spark, and the candidate brief open in its dialog.

import { useSyncExternalStore } from "react";
import type { RoleId } from "../agent/roles";
import type { BriefCtx } from "../agent/tools";

/** What to do once the conversation opens: ask a question, or start recruiter mode. */
export type Pending = { q?: string; match?: boolean };
export type Point = { x: number; y: number };

interface State {
  open: boolean;
  pending: Pending | null;
  tour: number | null;
  tourRole: RoleId | null; // a tour for this role (its works only, with the hero and contact), or the general one
  anchor: Point; // where the spark rests while the conversation is open
  hero: boolean; // Sana's place in the hero is on screen: the moving spark hides, Ctrl/⌘ K goes there
  fan: boolean; // her menu of petals, open around the spark while the conversation is open
}

/** The spark's live position, written by SanaSpark on every frame, and its button (her menu opens from it). */
export const sparkPos: Point = { x: 0, y: 0 };
export const sparkEl: { current: HTMLButtonElement | null } = { current: null };

let state: State = { open: false, pending: null, tour: null, tourRole: null, anchor: { x: 0, y: 0 }, hero: false, fan: false };
let opener: HTMLElement | null = null;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useSana = () => useSyncExternalStore(subscribe, () => state);

/** Opens the conversation; focus goes back to `from` (or whatever had it) when it closes. */
export function openSana(p: Pending = {}, from?: HTMLElement | null, opts: { center?: boolean } = {}) {
  if (!state.open) opener = from ?? (document.activeElement as HTMLElement | null);
  const anchor = opts.center ? { x: innerWidth / 2, y: innerHeight / 2 } : { ...sparkPos };
  set({ open: true, pending: p.q || p.match ? p : state.pending, tour: null, anchor: state.open ? state.anchor : anchor });
}

export function closeSana() {
  if (!state.open) return;
  set({ open: false, fan: false });
  const o = opener;
  opener = null;
  if (o?.isConnected) o.focus({ preventScroll: true });
}

/** The conversation reads the waiting question once. */
export function takePending(): Pending | null {
  const p = state.pending;
  state = { ...state, pending: null };
  return p;
}

export const startTour = (role: RoleId | null = null) => {
  closeSana();
  set({ tour: 0, tourRole: role });
};
export const setTourStep = (n: number | null) => set({ tour: n });
/** While the conversation is open, the spark opens and closes her menu of petals (the ✕, Esc or a click outside
 * close the conversation). */
export const setChatFan = (fan: boolean) => {
  if (state.fan !== fan) set({ fan });
};
export const setHeroInView = (hero: boolean) => {
  if (state.hero !== hero) set({ hero });
};
export const heroInView = () => state.hero;

/** The candidate brief open in its dialog (src/components/BriefDialog.tsx), or null. */
let brief: BriefCtx | null = null;
const briefListeners = new Set<() => void>();
export const useBrief = () =>
  useSyncExternalStore(
    (l) => (briefListeners.add(l), () => briefListeners.delete(l)),
    () => brief,
  );
export function openBrief(ctx: BriefCtx) {
  brief = ctx;
  briefListeners.forEach((l) => l());
}
export function closeBrief() {
  brief = null;
  briefListeners.forEach((l) => l());
}
