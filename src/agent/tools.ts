// Sana's tools: what she can do on the page while carrying out a task (src/lib/tasks.ts runs them, step by step).
// matchSkills only reads knowledge.ts; the page tools act through the page state, which PageProvider binds here
// (bindPage) so a task can run outside React. Every tool is safe to call when there is no page (tests, scripts).

import { CV_HREF } from "./knowledge";
import { provenSkill, roleById, roleSkills, type Proven, type RoleId } from "./roles";

export interface PageApi {
  setFilter: (f: string | null) => void;
  scrollTo: (sectionId: string) => void;
  openWork: (id: string) => void;
  openCase: (id: string) => void;
  closeCase: () => void;
}

let page: PageApi | null = null;
export const bindPage = (api: PageApi | null) => {
  page = api;
};

/** The skills of hers a role (or a pasted job description's skills) asks for; only skills with evidence. */
export function matchSkills(input: { role?: RoleId | null; skills?: string[] }): Proven[] {
  if (input.skills?.length) return input.skills.map(provenSkill).filter((x): x is Proven => x !== null);
  const role = roleById(input.role);
  return role ? roleSkills(role) : [];
}

/** Filters the works list (a field or skill id, or null for all). */
export const filterWorks = (value: string | null) => page?.setFilter(value);

export const scrollTo = (section: string) => page?.scrollTo(section);
export const openWork = (id: string) => page?.openWork(id);
export const openCaseStudy = (id: string) => page?.openCase(id);
export const closeCaseStudy = () => page?.closeCase();

/** A teal frame of light around an element for 2 s (.sana-hl in index.css). */
export function highlight(target: Element | string | null, ms = 2000) {
  if (typeof document === "undefined") return;
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (!el) return;
  el.classList.add("sana-hl");
  setTimeout(() => el.classList.remove("sana-hl"), ms);
}

export function downloadCV() {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = CV_HREF;
  a.download = "";
  a.click();
}

/** Copies text; false when the browser refuses (the page then shows the text instead). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** True when the element is on screen (a step that may not scroll only marks what the visitor can see). */
export function inView(el: Element | null): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight && r.height > 0;
}


/** Scrolls so an element sits just under the top bar (the works list rather than its section's title). */
export function scrollToElement(selector: string) {
  if (typeof document === "undefined") return;
  const el = document.querySelector(selector);
  if (!el) return;
  const top = el.getBoundingClientRect().top + scrollY - 96;
  window.scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
