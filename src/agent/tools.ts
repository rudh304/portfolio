// Sana's tools: what she can do on the page while carrying out a task (src/lib/tasks.ts runs them, step by step).
// matchSkills only reads knowledge.ts; the page tools act through the page state, which PageProvider binds here
// (bindPage) so a task can run outside React. Every tool is safe to call when there is no page (tests, scripts).

import { workById } from "../data/projects";
import { barBottom, docTop, scrollToY } from "../lib/scroller";
import { BEYOND, CASE_STUDIES, CONTACT, CV_HREF, PROFILE, PROJECTS, STRENGTHS, type Lang } from "./knowledge";
import { provenSkill, roleById, roleCase, roleSkills, ROLES, type Proven, type RoleId } from "./roles";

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


/** Scrolls so an element sits just under the top bar (the works list rather than its section's title), through the
 * page's own scrolling (src/lib/scroller.ts): the works stay the active section on the way. */
export function scrollToElement(selector: string) {
  if (typeof document === "undefined") return;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return;
  scrollToY(() => docTop(el) - barBottom() - 24, el.closest<HTMLElement>("[data-s]")?.dataset.s ?? null);
}

// ── buildBrief: the candidate brief (one A4 page), from knowledge.ts only ─────────────────────

export interface BriefCtx {
  role: RoleId | null; // null: a professional summary with no role
  skills?: string[];   // the skills a pasted job description asked for (instead of the role's)
}

export interface Brief {
  lang: Lang;
  slug: string; // the brief's fixed link: #brief-<slug>
  name: string;
  title: string;
  date: string;
  availability: string;
  why: string[];
  skills: string[];
  works: { id: string; name: string; line: string; url: string }[];
  finding: string | null;
  certificates: string[];
  contact: { email: string; linkedin: string; site: string };
  footer: string;
}

/** The hash of a brief's shareable link (raghdalmrshdi.com/#brief-data-analyst). */
export const briefSlug = (role: RoleId | null) => role ?? "summary";
export const briefFromSlug = (slug: string): BriefCtx | null =>
  slug === "summary" ? { role: null } : ROLES.some((r) => r.id === slug) ? { role: slug as RoleId } : null;

const SITE_HOST = CONTACT.site.replace(/^https?:\/\//, "");
const join = (items: string[], lang: Lang) => {
  if (items.length <= 1) return items.join("");
  if (lang === "ar") return items.slice(0, -1).join("، ") + "، و" + items[items.length - 1];
  return items.length === 2 ? items.join(" and ") : items.slice(0, -1).join(", ") + ", and " + items[items.length - 1];
};
/** A work's summary as one line: without its parentheses, up to its first «: ». */
export const oneLine = (text: string) => {
  const s = text.replace(/\s*\([^)]*\)/g, "").split(/:\s/)[0].trim();
  return /[.؟!]$/.test(s) ? s : s + ".";
};
/** The first sentence of a text (a period followed by a space ends it; 14.6 does not). */
const firstSentence = (text: string) => text.replace(/\*\*/g, "").split(/(?<=[.؟!])\s/)[0];

export function buildBrief(ctx: BriefCtx, lang: Lang, today: Date = new Date()): Brief {
  const role = roleById(ctx.role);
  const base = role ?? roleById("coop")!;
  const skills = matchSkills({ role: base.id, skills: ctx.skills });
  const works = base.works.map((id) => PROJECTS.find((p) => p.id === id)!).filter(Boolean);
  const first = works[0];
  const caseId = roleCase(base);
  const cs = CASE_STUDIES.find((c) => c.projectId === caseId);
  const beyond = skills.filter((x) => BEYOND.some((b) => b.id === x.id)).map((x) => x.name[lang]);
  const line = first.highlights[0]?.[lang] ?? oneLine(first.summary[lang]);
  const proof = lang === "en" && /^[A-Z][a-z]/.test(line) ? line[0].toLowerCase() + line.slice(1) : line;
  const ar = lang === "ar";

  const why = [
    ar
      ? `طالبة ${PROFILE.major.ar} بمعدل ${PROFILE.gpa}، وتتخرج في ${PROFILE.graduation}.`
      : `A ${PROFILE.major.en} student (GPA ${PROFILE.gpa}, graduating ${PROFILE.graduation}).`,
    role
      ? ar
        ? `تمتلك ${skills.length} من المهارات الأساسية لهذه الوظيفة، وتظهر كلٌّ منها في أعمالها المعروضة.`
        : `She has ${skills.length} of the core skills for this role, each shown in her published work.`
      : ar
        ? `أبرز نقاط قوتها: ${join(STRENGTHS.map((x) => x.name.ar), "ar")}.`
        : `Her key strengths: ${join(STRENGTHS.map((x) => x.name.en), "en")}.`,
    ar ? `في «${first.name.ar}»: ${proof}` : `In “${first.name.en}”: ${proof}`,
    ...(beyond.length ? [ar ? `ومن خارج تخصصها: ${join(beyond, "ar")}.` : `Beyond her major: ${join(beyond, "en")}.`] : []),
  ];

  return {
    lang,
    slug: briefSlug(ctx.role),
    name: PROFILE.name[lang],
    title: role ? (ar ? `ملف مرشّحة لـ: ${role.name.ar}` : `Candidate brief for: ${role.name.en}`) : ar ? "ملخص مهني" : "Professional summary",
    date: new Intl.DateTimeFormat(ar ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(today),
    availability: PROFILE.coop[lang],
    why,
    skills: skills.map((x) => x.name[lang]),
    works: works.map((p) => ({
      id: p.id,
      name: p.name[lang],
      line: oneLine(p.summary[lang]),
      url: workById(p.id)?.url ?? p.link ?? `${CONTACT.site}/#work-${p.id}`,
    })),
    finding: cs ? firstSentence(cs.steps[2].text[lang]) : null,
    certificates: PROFILE.certificates.slice(0, 2).map((c) => c[lang]),
    contact: { email: CONTACT.email, linkedin: CONTACT.linkedin, site: CONTACT.site },
    footer: ar ? `أعدّته سَنا تلقائيًا من ملف رغد على ${SITE_HOST}` : `Prepared automatically by Sana from Raghd's portfolio at ${SITE_HOST}`,
  };
}

// ── draftEmail: the interview request Sana drafts; she never sends anything herself ────────────

export interface EmailCtx {
  lang: Lang;
  name?: string;      // each of the three may be skipped
  org?: string;
  job?: string;       // typed, or the role's name when the role is known
  role: RoleId | null;
  link: string;       // the custom brief's link
}

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
}

/** The message, in Modern Standard Arabic or English: greeting, who writes and from where, the opportunity, the
 * match in one line, the brief's link, a request for a time. */
export function draftEmail(c: EmailCtx): EmailDraft {
  const ar = c.lang === "ar";
  const name = c.name?.trim(), org = c.org?.trim(), job = c.job?.trim();
  const role = roleById(c.role);
  const skills = role ? roleSkills(role) : [];
  const subject = ar
    ? `فرصة تدريب تعاوني${job ? `: ${job}` : ""}${org ? ` – ${org}` : ""}`
    : `Co-op opportunity${job ? `: ${job}` : ""}${org ? ` – ${org}` : ""}`;
  const who = ar
    ? name && org ? `أنا ${name} من ${org}.` : name ? `أنا ${name}.` : org ? `أتواصل معك من ${org}.` : ""
    : name && org ? `I'm ${name} from ${org}.` : name ? `I'm ${name}.` : org ? `I'm writing from ${org}.` : "";
  const top = skills.slice(0, 3).map((x) => x.name[c.lang]);
  const match = role
    ? ar
      ? `وجدتُ في ملفك ${skills.length} من المهارات الأساسية لهذه الوظيفة، منها ${join(top, "ar")}.`
      : `Your portfolio shows ${skills.length} of the core skills for this role, including ${join(top, "en")}.`
    : ar
      ? `لفت نظري في ملفك: ${join(STRENGTHS.map((x) => x.name.ar), "ar")}.`
      : `What caught my eye in your portfolio: ${join(STRENGTHS.map((x) => x.name.en.toLowerCase()), "en")}.`;
  const lines = ar
    ? [
        "مرحبًا رغد،",
        "",
        ...(who ? [who] : []),
        job ? `لدينا فرصة تدريب تعاوني بعنوان «${job}»، واطّلعتُ على ملفك في موقعك.` : "لدينا فرصة تدريب تعاوني، واطّلعتُ على ملفك في موقعك.",
        match,
        `ملفك المخصص لهذه الفرصة: ${c.link}`,
        "هل يناسبك تحديد موعد لمقابلة قصيرة خلال الأيام القادمة؟",
        "",
        "مع التحية،",
        ...(name ? [name] : []),
      ]
    : [
        "Hello Raghd,",
        "",
        ...(who ? [who] : []),
        job ? `We have a co-op opportunity, “${job}”, and I've looked at your portfolio.` : "We have a co-op opportunity, and I've looked at your portfolio.",
        match,
        `Your custom brief for this opportunity: ${c.link}`,
        "Would you be available for a short interview in the coming days?",
        "",
        "Best regards,",
        ...(name ? [name] : []),
      ];
  return { to: CONTACT.email, subject, body: lines.join("\n") };
}

/** A mailto: link with the subject and body encoded (line breaks as CRLF, spaces as %20, never "+"). */
export const mailtoLink = (d: EmailDraft) =>
  `mailto:${d.to}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body.replace(/\r?\n/g, "\r\n"))}`;
