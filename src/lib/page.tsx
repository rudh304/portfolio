// Page-level state shared by the works gallery, the viewer, the case-study dialog, and Sana (both entry points, and
// her tasks through src/agent/tools.ts).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CATEGORIES, SKILLS, type Category } from "../agent/knowledge";
import { bindPage } from "../agent/tools";
import { pinScene, type Scene } from "./scene";
import { barBottom, docTop, scrollToY } from "./scroller";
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

/** The page's sections, in order (the hero first). */
export const SECTION_IDS = ["hero", "gold", "data", "work", "skills", "certs", "contact"] as const;
const isSection = (id: string): id is (typeof SECTION_IDS)[number] => (SECTION_IDS as readonly string[]).includes(id);

/** Space between the top bar and a section's title once the page has gone there. */
export const TITLE_GAP = 12;


/** What a section's title is, for going there: its code label above the heading (or the heading, or itself). */
export const sectionTitle = (el: HTMLElement) => el.querySelector<HTMLElement>(".k") ?? el.querySelector<HTMLElement>("h2") ?? el;

/** Where the page goes for a section: its title just under the top bar (the hero: the very top). */
export function sectionY(id: string): number {
  const el = document.getElementById(id);
  if (!el || id === "hero") return 0;
  return docTop(sectionTitle(el)) - barBottom() - TITLE_GAP;
}

/**
 * Goes to a section at once (scrolling starts on the next frame), with its title just under the top bar, then
 * focuses it for keyboard and screen-reader users. Used by both bars, by Sana and by the browser's back button. The
 * section stays the active one all the way there. The address follows: a new history entry for a tap on the bars
 * (`push`), so Back returns to where the visitor was; otherwise it is only replaced.
 */
export function goToSection(sectionId: string, how: { push?: boolean; history?: boolean } = {}) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  if (isSection(sectionId)) pinScene(sectionId);
  scrollToY(() => sectionY(sectionId), sectionId);
  el.focus({ preventScroll: true });
  if (how.history === false) return;
  const url = sectionId === "hero" ? location.pathname + location.search : `#${sectionId}`;
  if (how.push && location.hash !== `#${sectionId}`) history.pushState(null, "", url);
  else history.replaceState(null, "", url);
}

/** Back and forward between sections; and a link opened at a section or a work (#work, #work-taif-rose) arrives
 * there once the fonts and pictures above it have settled, without a jump (dialogs open in BriefDialog.tsx). */
function useHistoryNav() {
  useEffect(() => {
    const onPop = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (!h || isSection(h)) goToSection(h || "hero", { history: false });
    };
    addEventListener("popstate", onPop);

    const h = decodeURIComponent(location.hash.slice(1));
    const work = h.startsWith("work-") ? document.querySelector<HTMLElement>(`[data-work="${CSS.escape(h.slice(5))}"]`) : null;
    if (!(isSection(h) && h !== "hero") && !work) return () => removeEventListener("popstate", onPop);
    history.scrollRestoration = "manual";
    const y = () => (work ? docTop(work) - barBottom() - TITLE_GAP : sectionY(h));
    const scene = (work ? "work" : h) as Scene;
    let live = true;
    const align = () => live && scrollToY(y, scene, true);
    const stop = () => (live = false);
    const opts = { passive: true, once: true } as const;
    addEventListener("wheel", stop, opts);
    addEventListener("touchstart", stop, opts);
    addEventListener("keydown", stop, { once: true });
    align();
    // Again once the fonts and pictures are in, and while the page above it keeps settling (up to 2.5 s).
    const ro = new ResizeObserver(align);
    const loaded = document.readyState === "complete" ? Promise.resolve() : new Promise((r) => addEventListener("load", r, { once: true }));
    void Promise.all([document.fonts?.ready, loaded]).then(() => {
      align();
      const main = document.getElementById("main");
      if (main && live) ro.observe(main);
    });
    const t = setTimeout(() => {
      ro.disconnect();
      live = false;
    }, 2500);
    return () => {
      removeEventListener("popstate", onPop);
      ro.disconnect();
      clearTimeout(t);
      live = false;
    };
  }, []);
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
  useHistoryNav();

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
