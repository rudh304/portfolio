// Sana's shared state, outside React so every entry point reaches the same conversation: her spark, the top bar's
// «اسأل سَنا», Ctrl/⌘ K and "/" all call openSana(). The conversation opens beside the spark, where it stopped;
// with Ctrl/⌘ K the spark first moves to the middle of the screen. Also the tour (which step, or null).

import { useSyncExternalStore } from "react";

/** What to do once the conversation opens: ask a question, or start recruiter mode. */
export type Pending = { q?: string; match?: boolean };
export type Point = { x: number; y: number };

interface State {
  open: boolean;
  pending: Pending | null;
  tour: number | null;
  anchor: Point; // where the spark rests while the conversation is open
}

/** The spark's live position, written by SanaSpark on every frame. */
export const sparkPos: Point = { x: 0, y: 0 };

let state: State = { open: false, pending: null, tour: null, anchor: { x: 0, y: 0 } };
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
  set({ open: false });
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

export const startTour = () => {
  closeSana();
  set({ tour: 0 });
};
export const setTourStep = (n: number | null) => set({ tour: n });
