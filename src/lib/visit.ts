// «لوحة زيارتك»: what this visitor did, kept on this device only (memory + sessionStorage).
// No cookies, nothing is sent anywhere, and the text of questions is never stored — only how many were asked.

import { useSyncExternalStore } from "react";

export interface Visit {
  questions: number;
  opened: string[]; // work ids opened in the viewer
  seen: string[]; // section ids viewed
  sectionMs: Record<string, number>; // time per section
  catMs: Record<string, number>; // time per work category (dashboards, web, ai, systems, security)
  totalMs: number; // visible time on the page
  pulse: number[]; // interactions per 10 s, last 24 buckets (sparkline)
}

const KEY = "visit";
const EMPTY: Visit = { questions: 0, opened: [], seen: [], sectionMs: {}, catMs: {}, totalMs: 0, pulse: [] };
export const PULSE_BUCKET_S = 10;
const PULSE_KEEP = 24;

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
let bucket = 0; // interactions in the current 10 s bucket
let ticks = 0;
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

const add = (rec: Record<string, number>, key: string | null, ms: number) => (key ? { ...rec, [key]: (rec[key] ?? 0) + ms } : rec);

export const visit = {
  askedQuestion: () => set({ ...state, questions: state.questions + 1 }),
  openedWork: (id: string) => !state.opened.includes(id) && set({ ...state, opened: [...state.opened, id] }),
  sawSection: (id: string) => !state.seen.includes(id) && set({ ...state, seen: [...state.seen, id] }),
  interacted: () => void bucket++,
  /** Called once a second while the page is visible. */
  tick: (section: string | null, category: string | null, ms = 1000) => {
    ticks++;
    let pulse = state.pulse;
    if (ticks % PULSE_BUCKET_S === 0 || pulse.length === 0) {
      pulse = [...pulse, bucket].slice(-PULSE_KEEP);
      bucket = 0;
    }
    set({
      ...state,
      totalMs: state.totalMs + ms,
      sectionMs: add(state.sectionMs, section, ms),
      catMs: add(state.catMs, category, ms),
      pulse,
    });
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useVisit = () => useSyncExternalStore(subscribe, () => state);

/** m:ss */
export const fmtDuration = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
