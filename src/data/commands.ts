// Commands the Ctrl/⌘ K bar runs instantly, without Sana. Anything that isn't a command goes to Sana (src/agent).
// Phrases are matched after normalization (hamza, taa marbuta, diacritics, case), so "اعرض اللوحات" = "أعرض اللوحات".
// Prefixed commands also work: "filter: Power BI", "open: بوصلة", "go: contact" (not shown; the buttons use plain words).
// Labels shown after a command are in src/i18n (commands.*, nav.links.*).

export type Command =
  | { type: "filter"; value: string | null } // category id, skill id, or null = all
  | { type: "scroll"; target: string }
  | { type: "open"; id: string }
  | { type: "download" }
  | { type: "lang" };

export const COMMANDS: { phrases: string[]; cmd: Command }[] = [
  { phrases: ["اعرض اللوحات", "وريني اللوحات", "اللوحات", "لوحات البيانات", "show dashboards", "dashboards"], cmd: { type: "filter", value: "dashboards" } },
  { phrases: ["ارني اعمال power bi", "اعرض اعمال power bi", "show her power bi work", "show power bi work"], cmd: { type: "filter", value: "powerbi" } },
  { phrases: ["مشاريع الامن", "اعرض مشاريع الامن", "الامن", "امن المعلومات", "security projects", "show security projects", "security"], cmd: { type: "filter", value: "security" } },
  { phrases: ["المنصات", "مواقع الويب", "المواقع", "web projects", "web"], cmd: { type: "filter", value: "web" } },
  { phrases: ["مشاريع الذكاء الاصطناعي", "ai projects"], cmd: { type: "filter", value: "ai" } },
  { phrases: ["تحليل النظم", "systems analysis"], cmd: { type: "filter", value: "systems" } },
  { phrases: ["كل الاعمال", "الكل", "مسح الفلتر", "all", "clear", "all work"], cmd: { type: "filter", value: null } },
  { phrases: ["حمل السيره", "السيره", "السيره الذاتيه", "download cv", "cv", "resume"], cmd: { type: "download" } },
  { phrases: ["البدايه", "الواجهه", "home", "top"], cmd: { type: "scroll", target: "hero" } },
  { phrases: ["النقاط الذهبيه", "golden points"], cmd: { type: "scroll", target: "gold" } },
  { phrases: ["البيانات", "data"], cmd: { type: "scroll", target: "data" } },
  { phrases: ["الاعمال", "المشاريع", "work", "projects"], cmd: { type: "scroll", target: "work" } },
  { phrases: ["المهارات", "skills"], cmd: { type: "scroll", target: "skills" } },
  { phrases: ["الشهادات", "التطوع", "certificates"], cmd: { type: "scroll", target: "certs" } },
  { phrases: ["التواصل", "تواصل", "contact"], cmd: { type: "scroll", target: "contact" } },
  { phrases: ["english", "انجليزي", "عربي", "arabic"], cmd: { type: "lang" } },
];

/** Ready-made commands shown as buttons in Sana's panel, in plain words. Each is a command above or a direct
 * request Sana runs at once («افتح بوصلة» opens the viewer); test-agent.ts checks both. */
export const QUICK_COMMANDS: Record<"ar" | "en", string[]> = {
  ar: ["أرني أعمال Power BI", "اعرض مشاريع الأمن", "افتح بوصلة", "افتح دراسة حالة الورد", "حمّل السيرة"],
  en: ["Show her Power BI work", "Show security projects", "Open Bosla", "Open the rose case study", "Download CV"],
};
