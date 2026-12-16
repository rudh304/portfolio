// Page-level state shared by the works gallery, the viewer, the case-study dialog, and Sana (both entry points, and
// her tasks through src/agent/tools.ts).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CATEGORIES, SKILLS, type Category } from "../agent/knowledge";
import { bindPage } from "../agent/tools";
import { noteOpened } from "./visitor";
import type { Work } from "../data/projects";

/** A filter is a category id (dashboards, web…) or a skill id (powerbi, bpmn…), same as the agent's filter action. */
export type Filter = string | null;

export const matchesFilter = (w: Work, f: Filter) => !f || w.categories.includes(f as Category) || w.skills.includes(f);

/** Label of a filter: the field name from the site copy, or the skill name. */
export function filterLabel(f: string, fields: Record<Category, string>, lang: "ar" | "en"): string {
  if (f in CATEGORIES) return fields[f as Category];
  const s = SKILLS.find((x) => x.id === f);
  return (lang === "ar" && s?.ar) || s?.name || f;
}

/**
 * Scrolls to a section at once (the same frame as the tap), under the top bar, then focuses it for keyboard and
 * screen-reader users. Used by both bars and by Sana; the URL hash follows without a jump.
 */
export function goToSection(sectionId: string) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  const top = sectionId === "hero" ? 0 : el.getBoundingClientRect().top + scrollY - 72;
  scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
  history.replaceState(null, "", `#${sectionId}`);
}

export type ViewerTab = "render" | "source" | "data" | "case";

interface PageCtx {
  filter: Filter;
  setFilter: (f: Filter) => void;
  viewing: { id: string; tab: ViewerTab } | null;
  openWork: (id: string, tab?: ViewerTab) => void;
  closeWork: () => void;
  caseStudy: string | null;
  openCase: (id: string) => void;
  closeCase: () => void;
  scrollTo: (sectionId: string) => void;
}

const Ctx = createContext<PageCtx | null>(null);

export function PageProvider({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<Filter>(null);
  const [viewing, setViewing] = useState<PageCtx["viewing"]>(null);
  const [caseStudy, setCaseStudy] = useState<string | null>(null);

  const openWork = useCallback((id: string, tab: ViewerTab = "render") => {
    noteOpened(id);
    setViewing({ id, tab });
  }, []);
  const closeWork = useCallback(() => setViewing(null), []);
  const openCase = useCallback((id: string) => setCaseStudy(id), []);
  const closeCase = useCallback(() => setCaseStudy(null), []);
  const scrollTo = useCallback((sectionId: string) => goToSection(sectionId), []);

  // Sana's tools (src/agent/tools.ts) act through the same state while she carries out a task.
  useEffect(() => {
    bindPage({ setFilter, scrollTo, openWork, openCase, closeCase });
    return () => bindPage(null);
  }, [openWork, openCase, closeCase, scrollTo]);

  const value = useMemo(
    () => ({ filter, setFilter, viewing, openWork, closeWork, caseStudy, openCase, closeCase, scrollTo }),
    [filter, viewing, openWork, closeWork, caseStudy, openCase, closeCase, scrollTo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePage() {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePage must be used inside <PageProvider>");
  return c;
}
