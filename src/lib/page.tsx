// Page-level state shared by the works grid, the skills table, the viewer, and (later) the query bar and agent.

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CATEGORIES, SKILLS, type Bi, type Category } from "../agent/knowledge";
import type { Work } from "../data/projects";

/** A filter is a category id (dashboards, web…) or a skill id (powerbi, bpmn…), same as the agent's filter action. */
export type Filter = string | null;

export const matchesFilter = (w: Work, f: Filter) => !f || w.categories.includes(f as Category) || w.skills.includes(f);

export function filterLabel(f: string): Bi {
  if (f in CATEGORIES) return CATEGORIES[f as Category].name;
  const s = SKILLS.find((x) => x.id === f);
  return { ar: s?.name ?? f, en: s?.name ?? f };
}

interface PageCtx {
  filter: Filter;
  setFilter: (f: Filter) => void;
  viewing: { id: string; page: number } | null;
  openWork: (id: string, page?: number) => void;
  closeWork: () => void;
  scrollTo: (sectionId: string) => void;
}

const Ctx = createContext<PageCtx | null>(null);

export function PageProvider({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<Filter>(null);
  const [viewing, setViewing] = useState<PageCtx["viewing"]>(null);

  const openWork = useCallback((id: string, page = 0) => setViewing({ id, page }), []);
  const closeWork = useCallback(() => setViewing(null), []);
  const scrollTo = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, []);

  const value = useMemo(
    () => ({ filter, setFilter, viewing, openWork, closeWork, scrollTo }),
    [filter, viewing, openWork, closeWork, scrollTo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePage() {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePage must be used inside <PageProvider>");
  return c;
}
