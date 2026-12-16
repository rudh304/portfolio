// Everything the agent knows about Raghd. The agent answers ONLY from this file.
// Keep project ids in sync with src/data/projects.ts.

import { ar, type Dict } from "../i18n/ar";
import { en } from "../i18n/en";

/** A bilingual value read from the site copy (src/i18n), so the agent and the page never disagree. */
const fromCopy = (pick: (d: Dict) => string): Bi => ({ ar: pick(ar), en: pick(en) });

export type Lang = "ar" | "en";
export type Bi = { ar: string; en: string };

export type Action =
  | { type: "filter"; value: string }          // filter the works grid (category id or skill id)
  | { type: "open"; projectId: string }        // open a project card / viewer
  | { type: "case"; projectId: string }        // open a work's case study
  | { type: "scroll"; target: string }         // scroll to a section id
  | { type: "download"; href: string }         // download a file
  | { type: "copy"; value: string }            // copy text (her email) to the clipboard
  | { type: "link"; href: string; kind: "email" | "linkedin" | "x" } // open a link (mailto, LinkedIn, X)
  | { type: "tour" }                           // Sana walks the visitor through the page
  | { type: "match" };                         // recruiter mode: paste a job description

export const CV_HREF = "/Raghd_Almrshdi_CV_ATS.pdf";

export const CONTACT = {
  email: "raghdalmrshdi1@outlook.sa",
  linkedin: "https://www.linkedin.com/in/raghd-n-almrshdi-a95a38389",
  x: "@rudhalmrshdi",
  site: "https://raghdalmrshdi.com",
};

export type Category = "dashboards" | "web" | "ai" | "systems" | "security";

export const CATEGORIES: Record<Category, { name: Bi; keywords: string[] }> = {
  dashboards: { name: { ar: "لوحات البيانات", en: "data dashboards" }, keywords: ["لوحه", "لوحات", "داشبورد", "داش بورد", "dashboard", "dashboards", "power bi", "باور", "تقارير", "تقرير", "report", "bi", "ذكاء الاعمال", "business intelligence", "تحليل بيانات", "data analysis", "بيانات", "data", "analytics", "تحليل"] },
  web: { name: { ar: "المنصات التفاعلية وتطوير الويب", en: "interactive web platforms" }, keywords: ["مواقع", "موقع", "ويب", "web", "website", "منصه", "منصات", "platform", "frontend", "فرونت", "html", "css", "javascript", "جافا سكربت", "react", "رياكت", "تطوير", "برمجه", "برمج", "coding", "developer", "تفاعلي", "interactive", "vercel"] },
  ai: { name: { ar: "الذكاء الاصطناعي", en: "AI" }, keywords: ["ذكاء اصطناعي", "الذكاء الاصطناعي", "ai", "وكيل", "agent", "chatbot", "شات", "بوت", "llm", "prompt", "برومبت"] },
  systems: { name: { ar: "تحليل وتصميم النظم", en: "systems analysis and design" }, keywords: ["تحليل نظم", "تصميم نظم", "systems analysis", "تحليل النظم", "bpmn", "uml", "erd", "متطلبات", "requirements", "قاعده بيانات", "قواعد بيانات", "database", "نمذجه", "modeling", "use case", "اداره مشاريع", "project management", "pmi", "wbs", "نظام", "system", "business analyst", "محلل اعمال", "محلل نظم"] },
  security: { name: { ar: "أمن المعلومات وإدارة المخاطر", en: "information security and risk" }, keywords: ["امن", "سيبراني", "security", "cyber", "مخاطر", "risk", "حمايه", "nca", "iso", "nist", "ecc", "امن معلومات"] },
};

export interface Project {
  id: string;
  name: Bi;
  aliases: string[];
  categories: Category[];
  skills: string[];          // skill ids
  summary: Bi;
  highlights: Bi[];
  link?: string;
}

export const PROJECTS: Project[] = [
  {
    id: "ai-journey",
    name: { ar: "رحلة الذكاء الاصطناعي", en: "AI Journey" },
    aliases: ["رحله الذكاء", "رحله الذكاء الاصطناعي", "ai journey", "850", "نماذج الذكاء", "epoch"],
    categories: ["dashboards", "ai"],
    skills: ["powerbi", "dataviz"],
    summary: {
      ar: "تقرير Power BI من 10 صفحات يحلل 850 نموذجًا بارزًا للذكاء الاصطناعي بين 1950 و2025 (مصدر البيانات: Epoch AI).",
      en: "A 10-page Power BI report analyzing 850 notable AI models from 1950 to 2025 (data: Epoch AI).",
    },
    highlights: [
      { ar: "أكثر من نصف النماذج ظهرت منذ 2020 (431 نموذجًا).", en: "Over half of the models appeared since 2020 (431 models)." },
      { ar: "68% من النماذج بمشاركة الشركات، وجوجل وحدها 186 نموذجًا.", en: "68% of models involve companies; Google alone has 186." },
      { ar: "أمريكا تشارك في 63% من النماذج، وللسعودية والإمارات 10 نماذج.", en: "The USA takes part in 63% of models; Saudi Arabia and the UAE have 10." },
      { ar: "42% من النماذج معروفة الإتاحة مفتوحة الأوزان.", en: "42% of models with known access are open-weight." },
    ],
  },
  {
    id: "taif-rose",
    name: { ar: "تحليل مبيعات مزارع الورد الطائفي 2025", en: "Taif Rose Farms Sales Analysis 2025" },
    aliases: ["الورد", "ورد", "الورد الطائفي", "ورد طايفي", "مزارع", "taif rose", "rose"],
    categories: ["dashboards"],
    skills: ["powerbi", "excel", "powerquery", "dax", "dataviz"],
    summary: {
      ar: "لوحتا Power BI لمبيعات خمس مزارع ورد في الطائف خلال 2025: إيرادات 411,730 ريال، أرباح 244,871 ريال، هامش ربح 59.5%، 820 طلبًا، ومتوسط تقييم 4.1 من 5.",
      en: "Two Power BI dashboards on 2025 sales of five Taif rose farms: SAR 411,730 revenue, SAR 244,871 profit, 59.5% margin, 820 orders, 4.1/5 average rating.",
    },
    highlights: [
      { ar: "موسم القطف (مارس–مايو) جلب 43% من إيرادات السنة.", en: "The harvest season (Mar–May) brought 43% of yearly revenue." },
      { ar: "محلات الجملة 52% من الإيرادات.", en: "Wholesale shops made up 52% of revenue." },
      { ar: "الطائف أكبر سوق بـ 39% من الإيرادات.", en: "Taif is the largest market at 39% of revenue." },
    ],
  },
  {
    id: "bosla",
    name: { ar: "بوصلة", en: "Bosla" },
    aliases: ["بوصله", "bosla", "مرشد وظيفي", "مسار وظيفي", "career"],
    categories: ["ai", "web"],
    skills: ["ai", "web"],
    summary: {
      ar: "وكيل ذكاء اصطناعي ثنائي اللغة يرشد طلاب نظم المعلومات الإدارية إلى المسار الوظيفي المناسب عبر محادثة.",
      en: "A bilingual AI agent that guides MIS students to a suitable career path through a chat.",
    },
    highlights: [],
    link: "https://bosla.raghdalmrshdi.com",
  },
  {
    id: "under-the-light",
    name: { ar: "تحت الضوء", en: "Under the Light" },
    aliases: ["تحت الضوء", "under the light", "المسرح", "مسرح", "theater"],
    categories: ["web"],
    skills: ["web"],
    summary: {
      ar: "منصة مراجعة تفاعلية لمقرر تطوير تطبيقات الأجهزة الذكية بفكرة المسرح: 21 «عرضًا» في HTML وCSS وJavaScript.",
      en: "A theater-themed interactive review platform for the smart-device apps course: 21 “shows” on HTML, CSS, and JavaScript.",
    },
    highlights: [],
    link: "https://under-the-light.raghdalmrshdi.com",
  },
  {
    id: "bi-order",
    name: { ar: "طلبٌ واحد", en: "One Order" },
    aliases: ["طلب واحد", "one order", "المقهى", "مقهى", "cafe", "bi order"],
    categories: ["web"],
    skills: ["web", "bi"],
    summary: {
      ar: "منصة مراجعة تفاعلية لمقرر ذكاء الأعمال: قصة مقهى في الطائف، والزائر محللة بيانات تتبع طلبًا واحدًا عبر 6 محطات تحليلية.",
      en: "An interactive Business Intelligence review: a Taif café story where you follow one order through 6 analytics stations.",
    },
    highlights: [],
    link: "https://bi-order.raghdalmrshdi.com",
  },
  {
    id: "rasin-night",
    name: { ar: "ليلة في رصين", en: "A Night in Rasin" },
    aliases: ["ليله في رصين", "ليله رصين", "rasin night", "night in rasin"],
    categories: ["web", "security"],
    skills: ["web", "security"],
    summary: {
      ar: "منصة مراجعة تفاعلية لمقرر أمن المعلومات وإدارة المخاطر: 7 فصول، ووضع قصة بغرف وأدلة وأبواب تُفتح بالإجابة.",
      en: "An interactive review for the information security and risk course: 7 chapters and a story mode with rooms that unlock by answering.",
    },
    highlights: [],
    link: "https://rasin-night.raghdalmrshdi.com",
  },
  {
    id: "rasin-center",
    name: { ar: "مركز رصين للأمن والحماية + سجل المخاطر", en: "Rasin Security Center + Risk Register" },
    aliases: ["رصين", "سجل المخاطر", "سجل مخاطر", "خريطه حراريه", "rasin", "risk register", "heat map"],
    categories: ["security", "systems"],
    skills: ["security", "risk"],
    summary: {
      ar: "تصميم أمن مادي لمبنى من 3 طوابق (5 مناطق أمنية، 54 غرفة، 144 جهازًا أمنيًا) مربوط بـ ECC-2:2024 وISO/IEC 27001 وNIST SP 800-53، مع سجل مخاطر على نموذج الهيئة الوطنية للأمن السيبراني.",
      en: "Physical security design for a 3-floor center (5 zones, 54 rooms, 144 devices) mapped to ECC-2:2024, ISO/IEC 27001, and NIST SP 800-53, plus an NCA-template risk register.",
    },
    highlights: [
      { ar: "5 مخاطر، ومتوسط درجة الخطر نزل من 14.6 إلى 6.0 بعد المعالجة (خفض 59%).", en: "5 risks; the average risk score fell from 14.6 to 6.0 after treatment (59% reduction)." },
    ],
  },
  {
    id: "jarir-loyalty",
    name: { ar: "نظام الولاء لجرير", en: "Jarir Loyalty System" },
    aliases: ["جرير", "jarir", "ولاء", "loyalty", "نقاط", "مكافات"],
    categories: ["systems"],
    skills: ["requirements", "bpmn", "uml", "database"],
    summary: {
      ar: "إعادة تصميم برنامج الولاء لجرير: مقابلة مع مدير فرع الطائف، استبيان 72 عميلًا، مخططات Use Case وClass وBPMN، وقاعدة بيانات من 9 جداول.",
      en: "A redesign of Jarir's loyalty program: branch manager interview, 72-customer survey, use case, class, and BPMN diagrams, and a 9-table database.",
    },
    highlights: [],
  },
  {
    id: "sanadak",
    name: { ar: "سندك التقني", en: "Sanadak Tech" },
    aliases: ["سندك", "sanadak", "دعم فني"],
    categories: ["systems"],
    skills: ["pm", "uiux"],
    summary: {
      ar: "خطة مشروع وفق PMI لمنصة دعم فني: الميثاق، النطاق، WBS، المسار الحرج، وميزانية 500,000 ريال على 32 أسبوعًا.",
      en: "A PMI project plan for an IT support platform: charter, scope, WBS, critical path, and a SAR 500,000 budget over 32 weeks.",
    },
    highlights: [],
  },
];

/** `name` is the English/brand name; `ar` is used in Arabic replies when the name is not a brand (Power BI, Excel…). */
export interface Skill { id: string; name: string; ar?: string; aliases: string[] }

export const SKILLS: Skill[] = [
  { id: "powerbi", name: "Power BI", aliases: ["power bi", "powerbi", "باور بي اي", "باور بي", "باوربي"] },
  { id: "excel", name: "Excel", aliases: ["excel", "اكسل", "إكسل", "اكسيل"] },
  { id: "powerquery", name: "Power Query", aliases: ["power query", "باور كويري", "تنظيف البيانات", "data cleaning"] },
  { id: "dax", name: "DAX", aliases: ["dax", "داكس"] },
  { id: "dataviz", name: "Data visualization", ar: "تصوير البيانات", aliases: ["visualization", "رسوم بيانيه", "تصوير البيانات", "charts", "kpi", "مؤشرات"] },
  { id: "sql", name: "SQL", aliases: ["sql", "سيكول", "استعلامات", "mysql", "sql server"] },
  { id: "bi", name: "Business Intelligence", ar: "ذكاء الأعمال", aliases: ["ذكاء الاعمال", "business intelligence"] },
  { id: "requirements", name: "Requirements analysis", ar: "تحليل المتطلبات", aliases: ["متطلبات", "requirements", "جمع المتطلبات"] },
  { id: "bpmn", name: "BPMN", aliases: ["bpmn", "نمذجه العمليات", "عمليات"] },
  { id: "uml", name: "UML", aliases: ["uml", "use case", "class diagram", "مخططات"] },
  { id: "database", name: "Database design", ar: "تصميم قواعد البيانات", aliases: ["قاعده بيانات", "قواعد بيانات", "database", "erd", "جداول"] },
  { id: "pm", name: "Project management (PMI)", ar: "إدارة المشاريع (PMI)", aliases: ["اداره مشاريع", "project management", "pmi", "wbs", "agile", "scrum", "jira"] },
  { id: "uiux", name: "UI/UX", ar: "تصميم الواجهات وتجربة المستخدم", aliases: ["ui", "ux", "واجهات", "تجربه المستخدم", "تصميم واجهات"] },
  { id: "web", name: "HTML, CSS, JavaScript", ar: "HTML وCSS وJavaScript", aliases: ["html", "css", "javascript", "جافا سكربت", "react", "رياكت", "ويب", "web"] },
  { id: "ai", name: "AI agents and prompting", ar: "وكلاء الذكاء الاصطناعي وكتابة الأوامر", aliases: ["ذكاء اصطناعي", "ai", "prompt", "برومبت", "وكيل", "agent"] },
  { id: "security", name: "Information security", ar: "أمن المعلومات", aliases: ["امن", "security", "سيبراني", "cyber", "iso", "nist", "ecc", "nca"] },
  { id: "risk", name: "Risk management", ar: "إدارة المخاطر", aliases: ["مخاطر", "risk", "اداره المخاطر"] },
];

/**
 * Recruiter mode: how each skill may be written in a job description, in Arabic and English (normalized like
 * questions, so hamza and taa marbuta don't matter). Keys are SKILLS ids and BEYOND ids. A skill counts only when
 * Raghd has work or evidence for it (see matchJob in engine.ts), so nothing here can claim more than the site shows.
 */
export const JOB_SYNONYMS: Record<string, string[]> = {
  powerbi: ["power bi", "powerbi", "باور بي اي", "باور بي", "لوحات المعلومات", "لوحه المعلومات", "لوحات معلومات", "لوحات البيانات", "لوحات تحكم", "داشبورد", "dashboard", "dashboards", "bi tools"],
  excel: ["excel", "اكسل", "اكسيل", "spreadsheet", "spreadsheets", "جداول البيانات", "ms office", "microsoft office"],
  powerquery: ["power query", "باور كويري", "etl", "data cleaning", "data preparation", "data wrangling", "تنظيف البيانات", "تجهيز البيانات"],
  dax: ["dax", "داكس"],
  dataviz: ["data visualization", "data visualisation", "visualization", "visualisation", "تصوير البيانات", "رسوم بيانيه", "charts", "kpi", "kpis", "مؤشرات الاداء", "reporting", "reports", "تقارير", "data storytelling"],
  bi: ["business intelligence", "ذكاء الاعمال", "bi"],
  requirements: ["requirements", "requirement gathering", "متطلبات", "جمع المتطلبات", "تحليل المتطلبات", "business analysis", "business analyst", "محلل اعمال", "تحليل الاعمال", "user stories", "stakeholders", "brd"],
  bpmn: ["bpmn", "process modeling", "process modelling", "process mapping", "business process", "نمذجه العمليات", "اجراءات العمل", "سير العمل", "workflow", "workflows"],
  uml: ["uml", "use case", "use cases", "class diagram", "sequence diagram", "مخططات", "حالات الاستخدام"],
  database: ["database", "databases", "قواعد البيانات", "قاعده بيانات", "قاعده البيانات", "erd", "data modeling", "data modelling", "نمذجه البيانات", "schema"],
  pm: ["project management", "اداره المشاريع", "اداره مشاريع", "pmi", "pmp", "wbs", "agile", "scrum", "jira", "project plan", "خطه المشروع"],
  uiux: ["ui", "ux", "ui ux", "user experience", "user interface", "تجربه المستخدم", "واجهات المستخدم", "تصميم الواجهات", "figma", "فيجما", "wireframe", "wireframes", "prototyping", "prototype"],
  web: ["html", "css", "javascript", "js", "react", "frontend", "front end", "web development", "web developer", "تطوير الويب", "تطوير المواقع", "مطور ويب", "مواقع الويب", "web"],
  ai: ["artificial intelligence", "الذكاء الاصطناعي", "ذكاء اصطناعي", "ai", "llm", "llms", "chatbot", "chatbots", "generative ai", "genai", "ai agents", "وكلاء ذكيه"],
  security: ["information security", "cybersecurity", "cyber security", "امن المعلومات", "الامن السيبراني", "iso 27001", "nist", "nca", "ecc", "security"],
  risk: ["risk management", "risk assessment", "risk register", "اداره المخاطر", "تقييم المخاطر", "سجل المخاطر", "risk", "risks", "المخاطر"],
  writing: ["content writing", "copywriting", "كتابه المحتوى", "صناعه المحتوى", "content creation", "storytelling", "technical writing", "كتابه"],
  design: ["graphic design", "visual design", "تصميم جرافيك", "التصميم البصري", "canva", "كانفا"],
  presenting: ["presentation skills", "presentations", "presenting", "public speaking", "العروض التقديميه", "مهارات العرض", "مهارات التقديم", "الالقاء"],
  "learning-design": ["instructional design", "e learning", "elearning", "learning experience", "التصميم التعليمي", "التعليم الالكتروني"],
  prompting: ["prompt engineering", "prompting", "ادوات الذكاء الاصطناعي", "AI tools", "هندسه الاوامر"],
};

/** Skills Raghd lists but has no portfolio project proving yet. */
export const LEARNING_SKILLS: { name: string; aliases: string[] }[] = [
  { name: "Python (Pandas)", aliases: ["python", "بايثون", "pandas"] },
  { name: "Tableau", aliases: ["tableau", "تابلو"] },
  { name: "ERP (SAP / Odoo)", aliases: ["erp", "sap", "odoo", "اودو", "ساب"] },
];

/**
 * «النقاط الذهبية» (Golden Points): skills outside her core major that she is genuinely good at.
 * On the page they are five gold points far from the main cluster; they lift the quality of her core work.
 * Every entry must have real evidence.
 */
export interface BeyondSkill { id: string; name: Bi; aliases: string[]; evidence: Bi[]; projectIds: string[] }

export const BEYOND: BeyondSkill[] = [
  {
    id: "writing",
    name: { ar: "كتابة المحتوى والسرد القصصي", en: "Content writing and storytelling" },
    aliases: ["كتابه", "كتابه المحتوى", "محتوى", "صناعه المحتوى", "قصه", "قصص", "سرد", "writing", "content", "copywriting", "storytelling", "كاتبه", "تكتب"],
    evidence: [
      { ar: "عضوة في لجنة كتابة المحتوى في SPE International.", en: "Member of the Content Writing committee at SPE International." },
      { ar: "حوّلت ثلاثة مقررات إلى قصص تفاعلية كاملة: مسرح بـ21 عرضًا، ومقهى في الطائف، وليلة في مركز رصين.", en: "Turned three courses into full interactive stories: a 21-show theater, a Taif café, and a night at the Rasin center." },
    ],
    projectIds: ["under-the-light", "bi-order", "rasin-night"],
  },
  {
    id: "design",
    name: { ar: "التصميم البصري وتجربة المستخدم", en: "Visual and UX design" },
    aliases: ["تصميم", "مصممه", "تصمم", "جرافيك", "ديزاين", "design", "designer", "graphic", "ui", "ux", "هويه بصريه", "visual"],
    evidence: [
      { ar: "عضوة في لجنة التصميم في SPE International.", en: "Member of the Design committee at SPE International." },
      { ar: "لكل منصة من منصاتها هوية بصرية خاصة: المسرح، والمقهى، والليل.", en: "Each of her platforms has its own visual identity: the theater, the café, and the night." },
    ],
    projectIds: ["sanadak", "under-the-light", "rasin-night"],
  },
  {
    id: "presenting",
    name: { ar: "التقديم والعرض", en: "Presenting and public speaking" },
    aliases: ["تقديم", "القاء", "عرض تقديمي", "عروض", "تتكلم", "تقدم", "presentation", "presenting", "public speaking", "speaker", "خطابه"],
    evidence: [
      { ar: "قدّمت فعالية جامعية (10/2025) عرّفت فيها طالبات كلية إدارة الأعمال بتخصص نظم المعلومات الإدارية.", en: "Presented a university event (10/2025) introducing the MIS major to College of Business students." },
    ],
    projectIds: [],
  },
  {
    id: "learning-design",
    name: { ar: "تصميم تجارب التعلّم", en: "Learning experience design" },
    aliases: ["تعليم", "تعلم", "شرح", "مذاكره", "مراجعه", "learning", "teaching", "education design", "gamification", "تلعيب"],
    evidence: [
      { ar: "صممت منصات مراجعة بمراحل تُفتح بالتدريج، واختبارات وبطاقات، وتتبع للتقدم.", en: "Designed review platforms with unlockable stages, quizzes, flashcards, and progress tracking." },
    ],
    projectIds: ["bi-order", "rasin-night", "under-the-light"],
  },
  {
    id: "prompting",
    name: { ar: "التعامل مع الذكاء الاصطناعي وكتابة الأوامر", en: "AI prompting" },
    aliases: ["برومبت", "prompt", "prompting", "هندسه الاوامر", "اوامر الذكاء", "ادوات الذكاء الاصطناعي", "AI tools"],
    evidence: [
      { ar: "بنت وكيل «بوصلة» للإرشاد الوظيفي.", en: "Built the Bosla career-guidance agent." },
      { ar: "شهادة مبادئ الذكاء الاصطناعي من سدايا (09/2025).", en: "SDAIA AI Fundamentals certificate (09/2025)." },
    ],
    projectIds: ["bosla"],
  },
];

/** Page sections the agent can scroll to. Keep ids in sync with the page. */
export const SECTIONS: { id: string; name: Bi; keywords: string[] }[] = [
  { id: "gold", name: { ar: "النقاط الذهبية", en: "Golden Points" }, keywords: ["النقاط الذهبيه", "golden points", "outliers", "مهارات اخرى", "خارج التخصص"] },
  { id: "data", name: { ar: "البيانات", en: "Data" }, keywords: ["قسم البيانات", "data section"] },
  { id: "work", name: { ar: "الأعمال", en: "Work" }, keywords: ["الاعمال", "المشاريع", "work", "projects"] },
  { id: "skills", name: { ar: "المهارات", en: "Skills" }, keywords: ["المهارات", "skills"] },
  { id: "certs", name: { ar: "الشهادات والتطوع", en: "Certificates & volunteering" }, keywords: ["الشهادات", "certificates", "التطوع", "volunteering"] },
  { id: "contact", name: { ar: "التواصل", en: "Contact" }, keywords: ["التواصل", "contact"] },
];

/** The agent introduces herself as Sana (first person) and speaks of Raghd in the third person. */
export const SANA = {
  name: { ar: "سَنا", en: "Sana" },
  line: fromCopy((d) => d.sana.line),
  // Who she is, why her name, where the idea came from (intent about_sana). MSA, dialect and English.
  aliases: [
    "سنا", "sana", "من انتي", "من انت", "مين انتي", "مين انت", "اسمك", "ليش اسمك", "ليه اسمك", "لماذا اسمك", "معنى اسمك",
    "وش فكرتك", "ما فكرتك", "فكرتك", "من وين جات الفكره", "من اين جاءت الفكره", "من وين جت الفكره", "وش قصتك", "ما قصتك",
    "who are you", "your name", "why sana", "why the name", "what are you", "your idea", "where did the idea",
  ],
  /** Her answer about herself: inspired by (never part of) the Crown Prince's directive; she understands dialect. */
  about: {
    ar: "أنا سَنا، وكيل ملف رغد. اسمي «سَنا»، والسَّنا في لغتنا الضوء الساطع؛ يبدّد العتمة فيتبيّن به الطريق، وأنا ومضةٌ منه تُريك ما تبحث عنه. وفكرتي مستلهمة من توجيه سمو ولي العهد، الذي أُعلن في 25 نوفمبر 2026، بأن يكون لكل مواطن ومقيم وزائر وكيلٌ ذكي خاص به. أفهم الفصحى واللهجة، وأستطيع أن أفتح لك الأعمال، وأحمّل السيرة، وأطابق ملف رغد مع وصف وظيفتك. كلّفني بمهمة، كأن تبحث عن متدربة لوظيفة أو تحتاج ملخصًا عنها، وسأنجزها أمامك.",
    en: "I'm Sana, the agent of Raghd's portfolio. My name is Sana. In Arabic, sana is a bright light that clears the dark so the path can be seen, and I am a small flash of it that shows you what you're looking for. My idea is inspired by HRH the Crown Prince's directive, announced on 25 November 2026, that every citizen, resident and visitor should have their own AI agent. I understand Modern Standard Arabic and Saudi dialect as well as English, and I can open her work, download her CV, and match her profile with your job description. Assign me a task, like finding an intern for a role or preparing a summary of her, and I'll do it in front of you.",
  },
};

/**
 * Case studies (rose farms, Rasin). Steps: question → data/method → finding → recommendation/result.
 * **…** marks the highlighted part of a step.
 */
export interface CaseStudy { projectId: string; title: Bi; steps: { head: Bi; text: Bi }[] }

export const CASE_STUDIES: CaseStudy[] = (["taif-rose", "rasin-center"] as const).map((id) => ({
  projectId: id,
  title: fromCopy((d) => d.cases[id].title),
  steps: ar.cases[id].steps.map((_, i) => ({
    head: fromCopy((d) => d.cases[id].steps[i].head),
    text: fromCopy((d) => d.cases[id].steps[i].text),
  })),
}));

export const PROFILE = {
  name: { ar: "رغد المرشدي", en: "Raghd Almrshdi" },
  major: { ar: "نظم المعلومات الإدارية", en: "Management Information Systems" },
  gpa: "3.82/4.00",
  graduation: "2027",
  tagline: fromCopy((d) => d.hero.tagline),
  logoStory: {
    ar: "شعارها وردة طائفية، مستوحاة من ورد الطائف، ومرسومة على شكل «مخطط الوردة» لفلورنس نايتنجيل، أحد أشهر الرسوم البيانية في تاريخ تحليل البيانات. كل بتلة مجال من مجالات عملها، ولون البتلة يتدرّج بحسب طولها كما في أي رسم بياني حقيقي، والبتلة الذهبية الأطول هي نقطتها الذهبية: المهارات التي تجعل عملها مختلفًا.",
    en: "Her logo is a Taif rose, inspired by the famous roses of Taif and drawn as Florence Nightingale's “rose diagram”, one of the best-known charts in the history of data analysis. Each petal is an area of her work, its shade follows its length like a real chart, and the long golden petal is her golden point: the skills that make her work different.",
  },
  subtagline: fromCopy((d) => d.hero.sub),
  coop: {
    ar: "تبحث عن تدريب تعاوني يبدأ يناير 2027 لمدة 4 إلى 6 أشهر، والتدريب متطلب تخرج.",
    en: "She is looking for a 4–6 month COOP placement starting January 2027, as a graduation requirement.",
  },
  languages: { ar: "العربية (اللغة الأم) والإنجليزية (مستوى مهني).", en: "Arabic (native) and English (professional)." },
  certificates: [
    { ar: "مبادئ الذكاء الاصطناعي — سدايا، ضمن مبادرة مليون سعودي للذكاء الاصطناعي (09/2025)", en: "AI Fundamentals — SDAIA, part of the One Million Saudis in AI initiative (09/2025)" },
    { ar: "مقدمة في علم البيانات — مبادرة Beyond AI، مركز الدراسات المتقدمة في الذكاء الاصطناعي (ذكاء) بجامعة الملك سعود (شهادة إتمام، 12 ساعة تدريبية، 2026)", en: "Introduction to Data Science — Beyond AI Initiative, Center of Advanced Studies in AI (Thakaa), King Saud University (certificate of completion, 12 training hours, 2026)" },
    { ar: "ورشة ذكاء الأعمال — جامعة الطائف (11/2024)", en: "Business Intelligence Workshop — Taif University (11/2024)" },
    { ar: "تطوع في SPE International منذ 2025: عضوة في لجنة كتابة المحتوى ولجنة التصميم", en: "Volunteer at SPE International since 2025: Content Writing and Design committees" },
    { ar: "تقديم فعالية تعريفية (10/2025): عرّفت طالبات كلية إدارة الأعمال بتخصص نظم المعلومات الإدارية", en: "Hosted an introductory event (10/2025) presenting the MIS major to College of Business students" },
  ],
};

/**
 * Her three strengths in short (the same three as the «strengths» answer in engine.ts), each with the works that
 * show it. Used by Sana's tasks and the candidate brief.
 */
export const STRENGTHS: { name: Bi; projectIds: string[] }[] = [
  { name: { ar: "تحوّل البيانات إلى قرارات", en: "Turns data into decisions" }, projectIds: ["taif-rose", "ai-journey"] },
  { name: { ar: "تبني ما تحلّله", en: "Builds what she analyzes" }, projectIds: ["bosla", "under-the-light"] },
  { name: { ar: "تفكّر بمنطق الأنظمة", en: "Thinks in systems" }, projectIds: ["jarir-loyalty", "rasin-center"] },
];
