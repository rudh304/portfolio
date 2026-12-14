// Commands the query bar runs instantly, without the agent. Anything that isn't a command goes to the agent (src/agent).
// Phrases are matched after normalization (hamza, taa marbuta, diacritics, case), so "اعرض اللوحات" = "أعرض اللوحات".
// Prefixed commands also work: "filter: Power BI", "group: tool", "open: بوصلة".

import type { Bi } from "../agent/knowledge";

export type Command =
  | { type: "filter"; value: string | null } // category id, skill id, or null = all
  | { type: "group"; value: "none" | "kind" | "tool" | "course" }
  | { type: "scroll"; target: string }
  | { type: "open"; id: string }
  | { type: "download" }
  | { type: "inspect" }
  | { type: "theme" }
  | { type: "lang" };

export const COMMANDS: { phrases: string[]; cmd: Command; label: Bi }[] = [
  { phrases: ["اعرض اللوحات", "وريني اللوحات", "اللوحات", "لوحات البيانات", "show dashboards", "dashboards"], cmd: { type: "filter", value: "dashboards" }, label: { ar: "فلترة: لوحات البيانات", en: "Filter: dashboards" } },
  { phrases: ["مشاريع الامن", "الامن", "امن المعلومات", "security projects", "security"], cmd: { type: "filter", value: "security" }, label: { ar: "فلترة: الأمن والمخاطر", en: "Filter: security" } },
  { phrases: ["المنصات", "مواقع الويب", "المواقع", "web projects", "web"], cmd: { type: "filter", value: "web" }, label: { ar: "فلترة: المنصات التفاعلية", en: "Filter: web platforms" } },
  { phrases: ["مشاريع الذكاء الاصطناعي", "ai projects"], cmd: { type: "filter", value: "ai" }, label: { ar: "فلترة: الذكاء الاصطناعي", en: "Filter: AI" } },
  { phrases: ["تحليل النظم", "systems analysis"], cmd: { type: "filter", value: "systems" }, label: { ar: "فلترة: تحليل النظم", en: "Filter: systems" } },
  { phrases: ["كل الاعمال", "الكل", "مسح الفلتر", "all", "clear", "all work"], cmd: { type: "filter", value: null }, label: { ar: "إزالة الفلتر", en: "Clear filter" } },
  { phrases: ["حمل السيره", "السيره", "السيره الذاتيه", "download cv", "cv", "resume"], cmd: { type: "download" }, label: { ar: "تحميل السيرة", en: "Download CV" } },
  { phrases: ["عني", "نبذه", "about"], cmd: { type: "scroll", target: "about" }, label: { ar: "انتقال: عنّي", en: "Go: about" } },
  { phrases: ["الاعمال", "المشاريع", "work", "projects"], cmd: { type: "scroll", target: "work" }, label: { ar: "انتقال: الأعمال", en: "Go: work" } },
  { phrases: ["المهارات", "skills"], cmd: { type: "scroll", target: "skills" }, label: { ar: "انتقال: المهارات", en: "Go: skills" } },
  { phrases: ["القيم الخارجه", "outliers"], cmd: { type: "scroll", target: "outliers" }, label: { ar: "انتقال: القيم الخارجة", en: "Go: outliers" } },
  { phrases: ["الشهادات", "certificates"], cmd: { type: "scroll", target: "certificates" }, label: { ar: "انتقال: الشهادات", en: "Go: certificates" } },
  { phrases: ["التواصل", "تواصل", "contact"], cmd: { type: "scroll", target: "contact" }, label: { ar: "انتقال: التواصل", en: "Go: contact" } },
  { phrases: ["فحص", "وضع الفحص", "inspect"], cmd: { type: "inspect" }, label: { ar: "وضع الفحص", en: "Inspect mode" } },
  { phrases: ["الوضع الفاتح", "الوضع الداكن", "light mode", "dark mode", "theme"], cmd: { type: "theme" }, label: { ar: "تبديل الألوان", en: "Toggle theme" } },
  { phrases: ["english", "انجليزي", "عربي", "arabic"], cmd: { type: "lang" }, label: { ar: "تبديل اللغة", en: "Switch language" } },
];

/** Ready-made commands shown as buttons in the query bar. */
export const QUICK_COMMANDS: Record<"ar" | "en", string[]> = {
  ar: ["اعرض اللوحات", "filter: Power BI", "مشاريع الأمن", "group: tool", "حمّل السيرة"],
  en: ["show dashboards", "filter: Power BI", "security projects", "group: tool", "download cv"],
};

/** Words accepted after "group:". */
export const GROUP_WORDS: Record<"none" | "kind" | "tool" | "course", string[]> = {
  none: ["none", "بدون", "لا شي"],
  kind: ["kind", "type", "نوع", "النوع", "نوع العمل"],
  tool: ["tool", "tools", "اداه", "الاداه", "ادوات", "الادوات"],
  course: ["course", "courses", "مقرر", "المقرر", "مقررات"],
};
