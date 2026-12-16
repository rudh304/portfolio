// What Sana remembers of this visit (sessionStorage only, on the visitor's device): the role and goal they gave
// her, the works they opened, and the time spent in each section. She uses it to name the role in later answers
// («لوظيفة محلل البيانات التي ذكرتها…»), to offer a tour for that role, and for her two offers (SanaSpark.tsx):
// a brief focused on a field after two works of it, and an interview request once a visitor with a role reaches
// the contact section.

import { useSyncExternalStore } from "react";
import type { Goal } from "../agent/engine";
import { PROJECTS, type Category } from "../agent/knowledge";
import { roleForField, type RoleId } from "../agent/roles";
import { getScene, subscribeScene, type Scene } from "./scene";
import { readStore, writeStore } from "./storage";

export interface Visitor {
  role: RoleId | null;
  goal: Goal | null;
  opened: string[];                         // works opened, in order
  dwell: Partial<Record<Scene, number>>;    // ms spent in each section
  offered: string[];                        // offers already made this visit
}

const KEY = "sana-visitor";
const empty = (): Visitor => ({ role: null, goal: null, opened: [], dwell: {}, offered: [] });

function load(): Visitor {
  try {
    return { ...empty(), ...JSON.parse(readStore("session", KEY) ?? "{}") };
  } catch {
    return empty();
  }
}

let v = load();
const listeners = new Set<() => void>();
const save = (patch: Partial<Visitor>) => {
  v = { ...v, ...patch };
  writeStore("session", KEY, JSON.stringify(v));
  listeners.forEach((l) => l());
};

export const visitor = () => v;
export const useVisitor = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => v,
  );

/** One of Sana's offers, for the spark to show (if it may: see SanaSpark.tsx). */
export type Offer = { kind: "field"; field: Category } | { kind: "interview" };
const offer = (o: Offer) => dispatchEvent(new CustomEvent<Offer>("sana-offer", { detail: o }));
const offerKey = (o: Offer) => (o.kind === "field" ? `field:${o.field}` : "interview");
export const markOffered = (o: Offer) => save({ offered: [...v.offered, offerKey(o)] });
export const wasOffered = (o: Offer) => v.offered.includes(offerKey(o));

export function noteGoal(goal: Goal, role: RoleId | null) {
  save({ goal, role: role ?? v.role });
}

/** A work opened: two of the same field make Sana offer a brief focused on it. */
export function noteOpened(id: string) {
  if (v.opened.includes(id)) return;
  save({ opened: [...v.opened, id] });
  const fields = PROJECTS.find((p) => p.id === id)?.categories ?? [];
  for (const f of fields) {
    if (!roleForField(f)) continue;
    const n = v.opened.filter((w) => PROJECTS.find((p) => p.id === w)?.categories.includes(f)).length;
    if (n >= 2 && !wasOffered({ kind: "field", field: f })) return offer({ kind: "field", field: f });
  }
}

/** Time per section, and the interview offer when a visitor with a role reaches the contact section. */
export function trackVisit(): () => void {
  let scene = getScene();
  let since = performance.now();
  const off = subscribeScene(() => {
    const next = getScene();
    if (next === scene) return;
    const now = performance.now();
    save({ dwell: { ...v.dwell, [scene]: (v.dwell[scene] ?? 0) + Math.round(now - since) } });
    scene = next;
    since = now;
    if (next === "contact" && v.role && !wasOffered({ kind: "interview" })) offer({ kind: "interview" });
  });
  return () => {
    off();
  };
}
