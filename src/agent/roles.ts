// The roles a visitor can hire Raghd for, used by Sana's goals (engine.ts → detectGoal). Each role has its names
// (Modern Standard Arabic, dialect and English, normalized like questions), its core skills (ids from SKILLS and
// BEYOND in knowledge.ts only) and the fields of her work it belongs to. A core skill counts as hers only when
// knowledge.ts shows work or evidence for it (provenSkill), so nothing here can claim more than the site shows;
// a skill without evidence (SQL) is simply not counted, and never listed as missing.

import { hasKeyword, normalize, tokens } from "./normalize";
import { BEYOND, CASE_STUDIES, PROJECTS, SKILLS, type Bi, type Category, type Lang } from "./knowledge";

export type RoleId = "data-analyst" | "systems-analyst" | "web-developer" | "security-risk" | "project-management" | "coop";

export interface Role {
  id: RoleId;
  name: Bi;              // the job, as a posting would name it
  seek: Bi;              // «تبحث عن متدربة في …»: what Sana understood
  ref: Bi;               // «لوظيفة … التي ذكرتها»: how later answers refer to it
  aliases: string[];
  skills: string[];      // core skills (SKILLS or BEYOND ids)
  categories: Category[];
  filter: string | null; // the works filter that shows this role's work (null = all)
  works: string[];       // the three works closest to the role, closest first
}

export const ROLES: Role[] = [
  {
    id: "data-analyst",
    name: { ar: "محلل بيانات", en: "Data analyst" },
    seek: { ar: "تبحث عن متدربة في تحليل البيانات", en: "you're looking for a data analysis intern" },
    ref: { ar: "لوظيفة محلل البيانات التي ذكرتها", en: "For the data analyst role you mentioned" },
    aliases: ["محلل بيانات", "محلله بيانات", "محللين بيانات", "تحليل بيانات", "تحليل البيانات", "محلل داتا", "محلله داتا", "ذكاء اعمال", "ذكاء الاعمال", "data analyst", "data analysis", "data analytics", "bi analyst", "bi developer", "business intelligence", "power bi"],
    skills: ["powerbi", "excel", "powerquery", "dax", "dataviz", "bi", "sql", "presenting"],
    categories: ["dashboards"],
    filter: "dashboards",
    works: ["taif-rose", "ai-journey", "bi-order"],
  },
  {
    id: "systems-analyst",
    name: { ar: "محلل نظم", en: "Systems analyst" },
    seek: { ar: "تبحث عن متدربة في تحليل النظم", en: "you're looking for a systems analysis intern" },
    ref: { ar: "لوظيفة محلل النظم التي ذكرتها", en: "For the systems analyst role you mentioned" },
    aliases: ["محلل نظم", "محلله نظم", "تحليل نظم", "تحليل النظم", "محلل اعمال", "محلله اعمال", "تحليل الاعمال", "systems analyst", "system analyst", "systems analysis", "business analyst", "business analysis"],
    skills: ["requirements", "bpmn", "uml", "database", "pm", "uiux", "sql"],
    categories: ["systems"],
    filter: "systems",
    works: ["jarir-loyalty", "sanadak", "rasin-center"],
  },
  {
    id: "web-developer",
    name: { ar: "مطور ويب وواجهات", en: "Web and front-end developer" },
    seek: { ar: "تبحث عن متدربة في تطوير الويب والواجهات", en: "you're looking for a web and front-end development intern" },
    ref: { ar: "لوظيفة تطوير الويب التي ذكرتها", en: "For the web developer role you mentioned" },
    aliases: ["مطور ويب", "مطوره ويب", "مطور واجهات", "مطوره واجهات", "مطورين ويب", "تطوير ويب", "تطوير الويب", "تطوير الواجهات", "تطوير واجهات", "تطوير مواقع", "تطوير المواقع", "مبرمج", "مبرمجه", "web developer", "web development", "front end", "frontend", "web designer"],
    skills: ["web", "uiux", "ai", "design", "learning-design"],
    categories: ["web"],
    filter: "web",
    works: ["under-the-light", "bi-order", "rasin-night"],
  },
  {
    id: "security-risk",
    name: { ar: "أمن المعلومات وإدارة المخاطر", en: "Information security and risk" },
    seek: { ar: "تبحث عن متدربة في أمن المعلومات وإدارة المخاطر", en: "you're looking for an information security and risk intern" },
    ref: { ar: "لوظيفة أمن المعلومات التي ذكرتها", en: "For the security role you mentioned" },
    aliases: ["امن معلومات", "امن المعلومات", "الامن السيبراني", "امن سيبراني", "سيبراني", "السيبراني", "اداره المخاطر", "اداره مخاطر", "مخاطر", "الحوكمه", "cybersecurity", "cyber security", "information security", "grc", "risk", "risk management", "security analyst"],
    skills: ["security", "risk", "requirements", "database"],
    categories: ["security"],
    filter: "security",
    works: ["rasin-center", "rasin-night", "jarir-loyalty"],
  },
  {
    id: "project-management",
    name: { ar: "إدارة المشاريع التقنية", en: "Technical project management" },
    seek: { ar: "تبحث عن متدربة في إدارة المشاريع التقنية", en: "you're looking for a technical project management intern" },
    ref: { ar: "لوظيفة إدارة المشاريع التي ذكرتها", en: "For the project management role you mentioned" },
    aliases: ["اداره مشاريع", "اداره المشاريع", "منسق مشاريع", "منسقه مشاريع", "منسق مشروع", "مكتب المشاريع", "مدير مشروع", "project coordinator", "project management", "project manager", "pmo"],
    skills: ["pm", "requirements", "risk", "bpmn", "presenting", "writing"],
    categories: ["systems"],
    filter: "systems",
    works: ["sanadak", "jarir-loyalty", "rasin-center"],
  },
  {
    id: "coop",
    name: { ar: "تدريب تعاوني عام", en: "General co-op" },
    seek: { ar: "تبحث عن متدربة لتدريب تعاوني عام", en: "you're looking for a general co-op intern" },
    ref: { ar: "للتدريب التعاوني الذي ذكرته", en: "For the co-op you mentioned" },
    aliases: ["تدريب تعاوني", "التدريب التعاوني", "تعاوني", "coop", "co op", "cooperative training", "general co op"],
    skills: ["powerbi", "dataviz", "requirements", "web", "ai", "security", "writing", "presenting"],
    categories: ["dashboards", "web", "ai", "systems", "security"],
    filter: null,
    works: ["taif-rose", "bosla", "rasin-center"],
  },
];

export const roleById = (id: string | null | undefined) => ROLES.find((r) => r.id === id) ?? null;

/** A skill of hers with its evidence: the works that show it (a golden point may have evidence without a work). */
export interface Proven { id: string; name: Bi; projectIds: string[] }

const skillBi = (s: { name: string; ar?: string }): Bi => ({ ar: s.ar ?? s.name, en: s.name });

/** The skill, if knowledge.ts shows work or evidence for it; otherwise null (never counted, never listed). */
export function provenSkill(id: string): Proven | null {
  const sk = SKILLS.find((s) => s.id === id);
  if (sk) {
    const projectIds = PROJECTS.filter((p) => p.skills.includes(id)).map((p) => p.id);
    return projectIds.length ? { id, name: skillBi(sk), projectIds } : null;
  }
  const b = BEYOND.find((x) => x.id === id);
  return b && b.evidence.length ? { id, name: b.name, projectIds: b.projectIds } : null;
}

/** The role's core skills that are hers, in the role's order. */
export const roleSkills = (role: Role): Proven[] => role.skills.map(provenSkill).filter((x): x is Proven => x !== null);

/** The role's case study, if one of its works has one. */
export const roleCase = (role: Role): string | null => role.works.find((id) => CASE_STUDIES.some((c) => c.projectId === id)) ?? null;

/** The role a text names (dialect too), the most specific first; the general co-op only when nothing else is named. */
export function detectRole(text: string): Role | null {
  const q = normalize(text), t = tokens(text);
  const hits = (r: Role) => r.aliases.filter((a) => hasKeyword(q, t, a)).length;
  const scored = ROLES.filter((r) => r.id !== "coop").map((r) => ({ r, n: hits(r) })).sort((a, b) => b.n - a.n);
  if (scored[0].n) return scored[0].r;
  const coop = roleById("coop")!;
  return hits(coop) ? coop : null;
}

/** The role a pasted job description is for: its names count most, then the core skills it asks for. */
export function roleFromJD(text: string, skillIds: string[]): Role | null {
  const q = normalize(text), t = tokens(text);
  const scored = ROLES.filter((r) => r.id !== "coop")
    .map((r) => ({ r, n: 3 * r.aliases.filter((a) => hasKeyword(q, t, a)).length + r.skills.filter((s) => skillIds.includes(s)).length }))
    .sort((a, b) => b.n - a.n);
  return scored[0].n ? scored[0].r : detectRole(text);
}

/** The role behind a field of her work (Sana's offer after two works of one field); AI has no role of its own. */
export const roleForField = (c: Category): Role | null =>
  roleById(({ dashboards: "data-analyst", systems: "systems-analyst", web: "web-developer", security: "security-risk" } as Partial<Record<Category, RoleId>>)[c]);

export const roleName = (r: Role, lang: Lang) => r.name[lang];
