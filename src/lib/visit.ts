// «لوحة زيارتك»: what this visitor did, kept on this device only (memory + sessionStorage).
// No cookies, nothing is sent anywhere, and the text of questions is never stored — only how many were asked.

import { useSyncExternalStore } from "react";

export interface Visit {
  questions: number;
  opened: string[]; // work ids opened in the viewer
  seen: string[]; // section ids viewed
  sectionMs: Record<string, number>; // time per section
}

const KEY = "visit";
const EMPTY: Visit = { questions: 0, opened: [], seen: [], sectionMs: {} };

function load(): Visit {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* storage blocked or corrupt: start fresh in memory */
  }
  return EMPTY;
}

let state: Visit = load();
const listeners = new Set<() => void>();

function set(next: Visit) {
  state = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* memory only */
  }
  listeners.forEach((l) => l());
}

export const visit = {
  askedQuestion: () => set({ ...state, questions: state.questions + 1 }),
  openedWork: (id: string) => !state.opened.includes(id) && set({ ...state, opened: [...state.opened, id] }),
  sawSection: (id: string) => !state.seen.includes(id) && set({ ...state, seen: [...state.seen, id] }),
  addTime: (id: string, ms: number) => set({ ...state, sectionMs: { ...state.sectionMs, [id]: (state.sectionMs[id] ?? 0) + ms } }),
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useVisit = () => useSyncExternalStore(subscribe, () => state);
