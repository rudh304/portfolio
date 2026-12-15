// Sana's shared state, outside React so every entry point reaches the same panel: the top bar's «اسأل سَنا», the
// hero box, Ctrl/⌘ K and "/", and the floating button all call openSana() (a question typed there travels with it).
// Also the tour (which step is on screen, or null).

import { useSyncExternalStore } from "react";

/** What to do once the panel opens: ask a question, or start recruiter mode. */
export type Pending = { q?: string; match?: boolean };

interface State {
  open: boolean;
  pending: Pending | null;
  tour: number | null;
}

let state: State = { open: false, pending: null, tour: null };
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

/** Opens the panel; focus goes back to `from` (or whatever had it) when it closes. */
export function openSana(p: Pending = {}, from?: HTMLElement | null) {
  if (!state.open) opener = from ?? (document.activeElement as HTMLElement | null);
  set({ open: true, pending: p.q || p.match ? p : state.pending, tour: null });
}

export function closeSana() {
  if (!state.open) return;
  set({ open: false });
  const o = opener;
  opener = null;
  if (o?.isConnected) o.focus({ preventScroll: true });
}

/** The panel reads the waiting question once. */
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
