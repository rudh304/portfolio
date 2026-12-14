// «تقرير زيارتك»: where the visitor spent most time, and which work to see next.
// The recommendation is the first work (in WORKS order) of the top category that hasn't been opened yet.

import type { Category } from "../agent/knowledge";
import { WORKS, type Work } from "../data/projects";
import type { Visit } from "./visit";

const MIN_MS = 5000; // below this, there isn't enough signal to say where time went

export interface Report {
  topCategory: Category | null;
  recommend: Work | null;
  allOpened: boolean;
}

export function buildReport(v: Visit): Report {
  const ranked = Object.entries(v.catMs).sort((a, b) => b[1] - a[1]);
  const topCategory = ranked[0] && ranked[0][1] >= MIN_MS ? (ranked[0][0] as Category) : null;
  const unopened = WORKS.filter((w) => !v.opened.includes(w.id));
  const recommend =
    (topCategory && unopened.find((w) => w.categories.includes(topCategory))) ||
    unopened.find((w) => w.categories.includes("dashboards")) ||
    unopened[0] ||
    null;
  return { topCategory, recommend, allOpened: unopened.length === 0 };
}
