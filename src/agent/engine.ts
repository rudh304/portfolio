// «سَنا» (Sana): a local, rule-based agent. No API, no network, answers only from knowledge.ts.
// It understands Saudi dialect as well as Modern Standard Arabic and English (the keyword lists below keep
// colloquial words on purpose), but always replies in Modern Standard Arabic (or English). Sana speaks of herself
// in the first person and of Raghd in the third person.
// Some answers are direct actions the page runs at once (`auto`): the tour, recruiter mode, copying her email,
// filtering the works, opening a work or a case study. Every answer comes with two follow-up questions.
// matchJob() compares a pasted job description with her skills, all locally. detectGoal() (at the end) finds a
// task to carry out (recruit, brief, fit check, interview) before any of this.

import { hasKeyword, isArabic, normalize, tokens } from "./normalize";
import { detectRole, roleById, roleFromJD, type RoleId } from "./roles";
import {
  type Action, type Bi, type Category, type Lang, type Project,
  BEYOND, CASE_STUDIES, CATEGORIES, CONTACT, CV_HREF, JOB_SYNONYMS, LEARNING_SKILLS, PROFILE, PROJECTS, SANA, SECTIONS, SKILLS,
} from "./knowledge";

export interface AgentReply {
  lang: Lang;
  text: string;              // plain text, may contain line breaks
  projectIds: string[];      // cards to show under the answer
  actions: Action[];         // page actions the UI may run (filter, open, scroll, download…)
  intent: string;            // which rule answered (for debugging and tests)
  confident: boolean;        // false = fallback answer
  auto: boolean;             // true = the UI runs the actions at once (a direct request)
  followUps: string[];       // two suggested next questions, in the reply's language
}

type Ctx = { q: string; t: string[]; lang: Lang };
type Body = Pick<AgentReply, "text" | "projectIds" | "actions">;

interface Intent {
  id: string;
  keywords: string[];
  weight?: number;
  answer: (ctx: Ctx) => Body;
}

/** Intents whose actions run without a click. */
const AUTO = new Set(["section", "cv", "tour", "jobmatch", "copy_email", "filter", "open_work", "open_case"]);

/**
 * Two follow-up questions per intent (each one is answered by an intent of its own; see test-agent.ts). Never the tour
 * or recruiter mode: those have their own buttons at the bottom of the panel.
 */
const FOLLOW_UPS: Record<string, Record<Lang, [string, string]>> = {
  greeting: { ar: ["ما أبرز نقاط قوتها؟","ما المنصات التي بنتها؟"], en: ["What are her key strengths?","What platforms has she built?"] },
  about_sana: { ar: ["ما أبرز نقاط قوتها؟","أرني لوحات البيانات"], en: ["What are her key strengths?","Show me her dashboards"] },
  thanks: { ar: ["كيف أتواصل معها؟","حمّل السيرة"], en: ["How can I contact her?","Download CV"] },
  strengths: { ar: ["ماذا اكتشفت في مبيعات الورد؟","ما مهاراتها من خارج التخصص؟"], en: ["What did she find in the rose sales?","Skills beyond her major?"] },
  beyond: { ar: ["ما المنصات التي بنتها؟", "افتح النقاط الذهبية"], en: ["What platforms has she built?", "Open the Golden Points"] },
  beyond_skill: { ar: ["ما مهاراتها من خارج التخصص؟", "ما المنصات التي بنتها؟"], en: ["Skills beyond her major?", "What platforms has she built?"] },
  section: { ar: ["ما أبرز نقاط قوتها؟","ما مهاراتها؟"], en: ["What are her key strengths?","What are her skills?"] },
  logo: { ar: ["ما مهاراتها من خارج التخصص؟", "أرني لوحات البيانات"], en: ["Skills beyond her major?", "Show me her dashboards"] },
  about: { ar: ["ما أبرز نقاط قوتها؟", "متى تبدأ التدريب التعاوني؟"], en: ["What are her key strengths?", "When can she start the co-op?"] },
  coop: { ar: ["كيف أتواصل معها؟", "حمّل السيرة"], en: ["How can I contact her?", "Download CV"] },
  education: { ar: ["ما شهاداتها؟", "ما أبرز نقاط قوتها؟"], en: ["What certificates does she have?", "What are her key strengths?"] },
  cv: { ar: ["كيف أتواصل معها؟","متى تبدأ التدريب التعاوني؟"], en: ["How can I contact her?","When can she start the co-op?"] },
  contact: { ar: ["انسخ البريد", "حمّل السيرة"], en: ["Copy her email", "Download CV"] },
  copy_email: { ar: ["حمّل السيرة", "متى تبدأ التدريب التعاوني؟"], en: ["Download CV", "When can she start the co-op?"] },
  certificates: { ar: ["ما مهاراتها؟", "ما مهاراتها من خارج التخصص؟"], en: ["What are her skills?", "Skills beyond her major?"] },
  languages: { ar: ["كيف أتواصل معها؟", "ما مهاراتها؟"], en: ["How can I contact her?", "What are her skills?"] },
  skills_overview: { ar: ["أعمال Power BI فقط","ما مهاراتها من خارج التخصص؟"], en: ["Only Power BI work","Skills beyond her major?"] },
  projects_overview: { ar: ["ماذا اكتشفت في مبيعات الورد؟", "ما المنصات التي بنتها؟"], en: ["What did she find in the rose sales?", "What platforms has she built?"] },
  case_study: { ar: ["ما أبرز نقاط قوتها؟", "حمّل السيرة"], en: ["What are her key strengths?", "Download CV"] },
  open_case: { ar: ["ما أبرز نقاط قوتها؟", "كيف أتواصل معها؟"], en: ["What are her key strengths?", "How can I contact her?"] },
  project: { ar: ["اعرض كل أعمالها", "ما أبرز نقاط قوتها؟"], en: ["Show all her work", "What are her key strengths?"] },
  open_work: { ar: ["اعرض كل أعمالها","ما أبرز نقاط قوتها؟"], en: ["Show all her work","What are her key strengths?"] },
  skill: { ar: ["اعرض كل أعمالها","ما مهاراتها؟"], en: ["Show all her work","What are her skills?"] },
  filter: { ar: ["اعرض كل أعمالها","ما مهاراتها؟"], en: ["Show all her work","What are her skills?"] },
  category: { ar: ["اعرض كل أعمالها", "ما أبرز نقاط قوتها؟"], en: ["Show all her work", "What are her key strengths?"] },
  learning: { ar: ["ما مهاراتها؟", "كيف أتواصل معها؟"], en: ["What are her skills?", "How can I contact her?"] },
  tour: { ar: ["ما أبرز نقاط قوتها؟","كيف أتواصل معها؟"], en: ["What are her key strengths?","How can I contact her?"] },
  jobmatch: { ar: ["ما أبرز نقاط قوتها؟", "حمّل السيرة"], en: ["What are her key strengths?", "Download CV"] },
  fallback: { ar: ["ما مهاراتها؟","ما أبرز نقاط قوتها؟"], en: ["What are her skills?","What are her key strengths?"] },
};
export const followUpsFor = (intent: string, lang: Lang): string[] => [...(FOLLOW_UPS[intent] ?? FOLLOW_UPS.fallback)[lang]];

/** Words that turn a skill or field into a direct filter ("أعمال Power BI فقط"). */
const FILTER_WORDS = ["فقط", "بس", "only", "just", "فلتر", "فلتري", "صفي", "filter"];
/** Words that turn a named work into "open it now". */
const OPEN_WORDS = ["افتح", "افتحي", "open"];

const L = (b: Bi, lang: Lang) => b[lang];
const list = (items: string[], lang: Lang) => {
  if (items.length <= 1) return items.join("");
  if (lang === "ar") return items.slice(0, -1).join("، ") + " و" + items[items.length - 1];
  if (items.length === 2) return items.join(" and ");
  return items.slice(0, -1).join(", ") + ", and " + items[items.length - 1];
};

const skillName = (s: { name: string; ar?: string }, lang: Lang) => (lang === "ar" && s.ar ? s.ar : s.name);
const byCategory = (c: Category) => PROJECTS.filter((p) => p.categories.includes(c));
const bySkill = (skillId: string) => PROJECTS.filter((p) => p.skills.includes(skillId));

function describeProject(p: Project, lang: Lang): string {
  const parts = [`${L(p.name, lang)}: ${L(p.summary, lang)}`];
  if (p.highlights.length) parts.push(p.highlights.slice(0, 2).map((h) => "• " + L(h, lang)).join("\n"));
  if (p.link) parts.push((lang === "ar" ? "الرابط: " : "Link: ") + p.link);
  return parts.join("\n");
}

const plainCS = (t: string) => t.replace(/\*\*/g, "");
function describeCase(projectId: string, lang: Lang): string | null {
  const c = CASE_STUDIES.find((x) => x.projectId === projectId);
  if (!c) return null;
  const pick = [0, 2, 3].map((i) => c.steps[i]);
  return [`«${L(c.title, lang)}»`, ...pick.map((st) => `• ${L(st.head, lang)}: ${plainCS(L(st.text, lang))}`)].join("\n");
}
const CASE_WORDS = ["اكتشف", "اكتشفت", "اكتشاف", "النتايج", "نتيجه", "توصيه", "توصيات", "دراسه الحاله", "دراسه حاله", "وش طلع", "وش لقت", "case study", "find", "finding", "findings", "found", "learn", "وجدت", "توصلت", "discover", "discovered", "insight", "insights", "recommend", "recommendation"];

const INTENTS: Intent[] = [
  {
    id: "greeting",
    keywords: ["مرحبا", "هلا", "السلام", "اهلا", "hi", "hello", "hey", "صباح", "مساء"],
    weight: 0.6,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? `أهلًا بك! ${SANA.line.ar} اسألني بالفصحى أو باللهجة عن ${PROFILE.name.ar}: نقاط قوتها أو أعمالها، أو اطلب مني فتح أي قسم.`
        : `Hi! ${SANA.line.en} Ask me, in English or Arabic (dialect too), about ${PROFILE.name.en}: her strengths or her work, or ask me to open any section.`,
      projectIds: [], actions: [],
    }),
  },
  {
    id: "about_sana",
    keywords: SANA.aliases,
    weight: 2,
    answer: ({ lang }) => ({ text: L(SANA.about, lang), projectIds: [], actions: [] }),
  },
  {
    id: "thanks",
    keywords: ["شكرا", "يعطيك العافيه", "مشكور", "thanks", "thank you", "جزاك"],
    weight: 0.6,
    answer: ({ lang }) => ({
      text: lang === "ar" ? "العفو! إن أردت التواصل مع رغد، فستجد بياناتها في آخر الصفحة." : "You're welcome! Raghd's contact details are at the end of the page.",
      projectIds: [], actions: [{ type: "scroll", target: "contact" }],
    }),
  },
  {
    id: "tour",
    keywords: ["جوله", "جولة", "عرفيني على الموقع", "عرفني على الموقع", "خذني في جوله", "tour", "show me around", "walk me through", "guided tour"],
    weight: 3,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? "حسنًا، سأتنقّل بك في الموقع قسمًا قسمًا. أوقف الجولة متى شئت، أو مرّر الصفحة بنفسك."
        : "Alright, I'll take you through the site one section at a time. Stop the tour whenever you like, or scroll on your own.",
      projectIds: [], actions: [{ type: "tour" }],
    }),
  },
  {
    id: "jobmatch",
    keywords: ["وصف وظيفه", "وصف الوظيفه", "وصف وظيفي", "وصف التدريب", "عندي وظيفه", "عندي فرصه", "طابقي", "طابق", "مطابقه", "وظيفتي", "job description", "match", "my job", "my role", "job posting", "jd"],
    weight: 3,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? "ألصق وصف الوظيفة أو التدريب هنا، بالعربية أو الإنجليزية، وسأطابقه مع ملف رغد. تتم المطابقة داخل متصفحك، ولا يُرسل النص إلى أي مكان."
        : "Paste the job or internship description here, in English or Arabic, and I'll match it with Raghd's profile. It's done in your browser; the text isn't sent anywhere.",
      projectIds: [], actions: [{ type: "match" }],
    }),
  },
  {
    id: "copy_email",
    keywords: ["انسخ", "نسخ", "انسخي", "انسخ الايميل", "انسخ البريد", "copy", "copy email", "copy her email"],
    weight: 3,
    answer: ({ lang }) => ({
      text: lang === "ar" ? `بريد رغد: ${CONTACT.email}` : `Raghd's email: ${CONTACT.email}`,
      projectIds: [], actions: [{ type: "copy", value: CONTACT.email }],
    }),
  },
  {
    id: "strengths",
    keywords: ["قوه", "قوتها", "نقاط القوه", "يميزها", "تميز", "تتميز", "مميز", "افضل", "ابرز", "strength", "strengths", "best", "stand out", "unique", "ليش", "ليه", "لماذا", "why", "hire", "نوظف", "توظيف", "مناسبه", "تناسب", "fit", "اقنعني", "convince"],
    weight: 1.2,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? [
            `أبرز نقاط قوة ${PROFILE.name.ar}:`,
            "• تحوّل البيانات إلى قرارات: لوحتا Power BI، إحداهما لمبيعات مزارع الورد الطائفي بهامش ربح 59.5% مع دراسة حالة كاملة.",
            "• تبني ما تحلّله: 3 منصات تفاعلية منشورة، ووكيل ذكاء اصطناعي اسمه «بوصلة».",
            "• تفكّر بمنطق الأنظمة: تحليل المتطلبات والنمذجة (BPMN وUML وقواعد البيانات)، وسجل مخاطر خفّض متوسط الخطر 59%.",
            "• ومن خارج تخصصها: تكتب المحتوى، وتصمّم، وتقدّم العروض، وتحوّل أي مادة إلى قصة.",
            `• معدلها ${PROFILE.gpa}.`,
          ].join("\n")
        : [
            `${PROFILE.name.en}'s key strengths:`,
            "• Turns data into decisions: two Power BI reports, including Taif rose farm sales at a 59.5% margin, with a full case study.",
            "• Builds what she analyzes: 3 published interactive platforms and an AI agent called Bosla.",
            "• Thinks in systems: requirements analysis and modeling (BPMN, UML, databases) and a risk register that cut average risk by 59%.",
            "• Beyond her major: she writes, designs, presents, and turns any material into a story.",
            `• GPA ${PROFILE.gpa}.`,
          ].join("\n"),
      projectIds: ["taif-rose", "bosla", "rasin-center"],
      actions: [],
    }),
  },
  {
    id: "beyond",
    keywords: ["مهارات اخرى", "مهارات ثانيه", "خارج التخصص", "غير تخصصها", "هوايات", "هوايه", "اهتمامات", "مواهب", "موهبه", "ابداع", "ابداعيه", "other skills", "hobbies", "talents", "creative", "outliers", "soft skills", "مهارات شخصيه", "النقاط الذهبيه", "golden points", "beyond", "outside her major", "outside", "besides"],
    weight: 2.5,
    answer: ({ lang }) => ({
      text: (lang === "ar" ? "مهارات من خارج تخصصها الأساسي، تُثري جودة عملها:\n" : "Skills outside her core major that lift the quality of her work:\n") +
        BEYOND.map((b) => `• ${L(b.name, lang)}: ${L(b.evidence[0], lang)}`).join("\n"),
      projectIds: ["under-the-light", "sanadak"],
      actions: [{ type: "scroll", target: "gold" }],
    }),
  },
  {
    id: "section",
    keywords: ["افتح", "اعرض", "روح", "ودني", "خذني", "انتقل", "اذهب", "قسم", "open", "go to", "take me", "section", "show"],
    weight: 0.5,
    answer: ({ lang }) => ({
      text: lang === "ar" ? `أي قسم تريد؟ ${list(SECTIONS.map((x) => x.name.ar), lang)}.` : `Which section? ${list(SECTIONS.map((x) => x.name.en), lang)}.`,
      projectIds: [], actions: [],
    }),
  },
  {
    id: "logo",
    keywords: ["شعار", "الشعار", "لوقو", "لوجو", "الورده", "ورده", "logo", "rose", "nightingale", "نايتنجيل", "الايقونه", "icon"],
    weight: 1.5,
    answer: ({ lang }) => ({ text: L(PROFILE.logoStory, lang), projectIds: ["taif-rose"], actions: [{ type: "scroll", target: "hero" }] }),
  },
  {
    id: "about",
    keywords: ["مين", "من هي", "عرفني", "نبذه", "تعريف", "who", "about", "introduce", "رغد"],
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? `${PROFILE.name.ar}، طالبة ${PROFILE.major.ar} بمعدل ${PROFILE.gpa}، وتتخرج في ${PROFILE.graduation}.\n«${PROFILE.tagline.ar}»\n${PROFILE.subtagline.ar}`
        : `${PROFILE.name.en} is a ${PROFILE.major.en} student (GPA ${PROFILE.gpa}, graduating ${PROFILE.graduation}).\n“${PROFILE.tagline.en}”\n${PROFILE.subtagline.en}`,
      projectIds: [], actions: [{ type: "scroll", target: "hero" }],
    }),
  },
  {
    id: "coop",
    keywords: ["تعاوني", "coop", "co op", "تدريب", "internship", "متاحه", "متى تبدا", "تبدا", "available", "availability", "start", "مده", "duration", "شهور", "اشهر"],
    weight: 1.1,
    answer: ({ lang }) => ({
      text: L(PROFILE.coop, lang) + (lang === "ar" ? `\nللتواصل: ${CONTACT.email}` : `\nContact: ${CONTACT.email}`),
      projectIds: [], actions: [{ type: "scroll", target: "contact" }],
    }),
  },
  {
    id: "education",
    keywords: ["معدل", "gpa", "تخصص", "major", "دراسه", "تخرج", "graduat", "education", "كليه", "مقررات", "courses"],
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? `تدرس ${PROFILE.major.ar}، ومعدلها ${PROFILE.gpa}، وموعد تخرجها المتوقع ${PROFILE.graduation}.`
        : `She studies ${PROFILE.major.en}, GPA ${PROFILE.gpa}, expected graduation ${PROFILE.graduation}.`,
      projectIds: [], actions: [{ type: "scroll", target: "hero" }],
    }),
  },
  {
    id: "cv",
    keywords: ["سيره", "cv", "resume", "سي في", "حمل", "download", "تحميل"],
    weight: 1.2,
    answer: ({ lang }) => ({
      text: lang === "ar" ? "تفضّل، هذه سيرتها الذاتية." : "Here's her CV.",
      projectIds: [], actions: [{ type: "download", href: CV_HREF }],
    }),
  },
  {
    id: "contact",
    keywords: ["تواصل", "اتواصل", "contact", "ايميل", "email", "بريد", "لينكدان", "لينكد ان", "linkedin", "رقم", "جوال", "phone", "reach"],
    weight: 1.1,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? `يمكنك التواصل مع رغد عبر:\n• البريد: ${CONTACT.email}\n• LinkedIn: ${CONTACT.linkedin}\n• X: ${CONTACT.x}`
        : `You can reach Raghd via:\n• Email: ${CONTACT.email}\n• LinkedIn: ${CONTACT.linkedin}\n• X: ${CONTACT.x}`,
      projectIds: [],
      actions: [
        { type: "copy", value: CONTACT.email },
        { type: "link", kind: "linkedin", href: CONTACT.linkedin },
        { type: "link", kind: "x", href: `https://x.com/${CONTACT.x.replace("@", "")}` },
        { type: "scroll", target: "contact" },
      ],
    }),
  },
  {
    id: "certificates",
    keywords: ["شهادات", "شهاده", "certificate", "certification", "دورات", "دوره", "course", "سدايا", "sdaia", "beyond ai", "ذكاء جامعه الملك سعود"],
    answer: ({ q, t, lang }) => {
      // Asked about data science: that certificate first, then the rest.
      const ds = ["علم البيانات", "علوم البيانات", "data science"].some((k) => hasKeyword(q, t, k));
      const all = PROFILE.certificates.map((c) => "• " + L(c, lang)).join("\n");
      return {
        text: ds
          ? (lang === "ar" ? `نعم، لديها شهادة «مقدمة في علم البيانات» من مبادرة Beyond AI بمركز الدراسات المتقدمة في الذكاء الاصطناعي (ذكاء) بجامعة الملك سعود: شهادة إتمام، 12 ساعة تدريبية، 2026.\n\nوشهاداتها كلها:\n` : `Yes. She has an Introduction to Data Science certificate from the Beyond AI Initiative at the Center of Advanced Studies in AI (Thakaa), King Saud University: a certificate of completion, 12 training hours, 2026.\n\nAll her certificates:\n`) + all
          : (lang === "ar" ? "شهاداتها ودوراتها:\n" : "Her certificates and training:\n") + all,
        projectIds: [], actions: [{ type: "scroll", target: "certs" }],
      };
    },
  },
  {
    id: "languages",
    keywords: ["لغات", "لغه", "انجليزي", "english", "language", "عربي"],
    answer: ({ lang }) => ({ text: L(PROFILE.languages, lang), projectIds: [], actions: [] }),
  },
  {
    id: "skills_overview",
    keywords: ["مهارات", "مهاره", "skills", "skill", "ادوات", "tools", "تقنيات", "تتقن", "تعرف", "تجيد", "قدرات", "stack"],
    answer: ({ lang }) => {
      const shown = SKILLS.filter((s) => bySkill(s.id).length).map((s) => skillName(s, lang));
      return {
        text: (lang === "ar" ? "مهاراتها التي تظهر في أعمالها: " : "Skills shown in her work: ") + list(shown, lang) + ".",
        projectIds: [], actions: [{ type: "scroll", target: "skills" }],
      };
    },
  },
  {
    id: "projects_overview",
    keywords: ["اعمال", "اعمالها", "مشاريع", "مشروع", "projects", "project", "work", "portfolio", "وريني", "ورني", "اعرض", "show", "شغل", "شغلها", "انجازات", "built", "build", "made", "created", "portfolio items"],
    weight: 0.8,
    answer: ({ lang }) => ({
      text: (lang === "ar" ? `لديها ${PROJECTS.length} أعمال في خمسة مجالات: ` : `She has ${PROJECTS.length} works across five areas: `) +
        list((Object.keys(CATEGORIES) as Category[]).map((c) => `${L(CATEGORIES[c].name, lang)} (${byCategory(c).length})`), lang) + ".",
      projectIds: PROJECTS.slice(0, 4).map((p) => p.id),
      actions: [{ type: "scroll", target: "work" }],
    }),
  },
];

/** Entity detection: projects, skills, categories, skills without published work. */
function findEntities(ctx: Ctx) {
  const has = (k: string) => hasKeyword(ctx.q, ctx.t, k);
  const projects = PROJECTS.filter((p) => [L(p.name, "ar"), L(p.name, "en"), ...p.aliases].some(has));
  const skills = SKILLS.filter((s) => [s.name, ...s.aliases].some(has));
  const learning = LEARNING_SKILLS.filter((s) => s.aliases.some(has));
  const cats = (Object.keys(CATEGORIES) as Category[]).filter((c) => CATEGORIES[c].keywords.some(has));
  const beyond = BEYOND.filter((b) => [L(b.name, "ar"), L(b.name, "en"), ...b.aliases].some(has));
  const sections = SECTIONS.filter((x) => [x.name.ar, x.name.en, ...x.keywords].some(has));
  return { projects, skills, learning, cats, beyond, sections };
}

function scoreIntent(intent: Intent, ctx: Ctx): number {
  let s = 0;
  for (const k of intent.keywords) if (hasKeyword(ctx.q, ctx.t, k)) s += 1;
  return s * (intent.weight ?? 1);
}

export function ask(question: string, forceLang?: Lang): AgentReply {
  const raw = (question || "").slice(0, 300);
  const lang: Lang = forceLang ?? (isArabic(raw) ? "ar" : "en");
  const ctx: Ctx = { q: normalize(raw), t: tokens(raw), lang };
  const reply = (r: Body, intent: string, confident = true): AgentReply =>
    ({ ...r, lang, intent, confident, auto: AUTO.has(intent), followUps: followUpsFor(intent, lang) });
  const has = (words: string[]) => words.some((w) => hasKeyword(ctx.q, ctx.t, w));

  if (!ctx.q) return reply(INTENTS[0].answer(ctx), "empty");

  const ents = findEntities(ctx);
  const scored = INTENTS.map((i) => ({ i, s: scoreIntent(i, ctx) })).sort((a, b) => b.s - a.s);
  const top = scored[0];

  // 0) Explicit navigation: "افتح قسم الشهادات" / "ودني للتواصل" / "go to contact".
  const navWords = ["افتح", "روح", "ودني", "خذني", "انتقل", "اذهب", "قسم", "open", "go to", "take me", "section"];
  if (ents.sections.length && navWords.some((w) => hasKeyword(ctx.q, ctx.t, w))) {
    const sec = ents.sections[0];
    return reply({
      text: lang === "ar" ? `تفضّل، هذا قسم «${sec.name.ar}».` : `Here's the ${sec.name.en} section.`,
      projectIds: [], actions: [{ type: "scroll", target: sec.id }],
    }, "section");
  }

  // Strong non-entity intents win outright (CV, contact, COOP, why-hire, certificates…).
  const entityFree = ["tour", "jobmatch", "copy_email", "about_sana", "logo", "cv", "contact", "coop", "strengths", "beyond", "certificates", "languages", "education", "greeting", "thanks"];
  if (top.s >= 1 && entityFree.includes(top.i.id) && !(ents.projects.length && top.i.id !== "strengths")) {
    return reply(top.i.answer(ctx), top.i.id);
  }

  // 1) A specific project was named → its case study when asked what was found, else describe it.
  const asksCase = CASE_WORDS.some((w) => hasKeyword(ctx.q, ctx.t, w));
  const withCase = ents.projects.find((p) => CASE_STUDIES.some((c) => c.projectId === p.id));
  if (withCase && has(OPEN_WORDS) && (asksCase || hasKeyword(ctx.q, ctx.t, "دراسه"))) {
    return reply({
      text: lang === "ar" ? `تفضّل، دراسة حالة «${L(withCase.name, lang)}».` : `Here's the case study for “${L(withCase.name, lang)}”.`,
      projectIds: [withCase.id],
      actions: [{ type: "case", projectId: withCase.id }],
    }, "open_case");
  }
  if (ents.projects.length && has(OPEN_WORDS)) {
    const p = ents.projects[0];
    return reply({
      text: lang === "ar" ? `تفضّل، هذا «${L(p.name, lang)}».` : `Here's “${L(p.name, lang)}”.`,
      projectIds: [p.id],
      actions: [{ type: "open", projectId: p.id }],
    }, "open_work");
  }
  if (withCase && (asksCase || ents.projects.length === 1 && hasKeyword(ctx.q, ctx.t, "دراسه"))) {
    return reply({
      text: describeCase(withCase.id, lang)!,
      projectIds: [withCase.id],
      actions: [{ type: "open", projectId: withCase.id }],
    }, "case_study");
  }
  if (ents.projects.length) {
    const ps = ents.projects.slice(0, 2);
    return reply({
      text: ps.map((p) => describeProject(p, lang)).join("\n\n"),
      projectIds: ps.map((p) => p.id),
      actions: [{ type: "open", projectId: ps[0].id }],
    }, "project");
  }

  // 1.5) A skill beyond her major (writing, design, presenting…) → what shows it.
  if (ents.beyond.length) {
    const b = ents.beyond[0];
    return reply({
      text: (lang === "ar" ? `نعم، ${b.name.ar}، وهي من مهاراتها خارج تخصصها الأساسي:\n` : `Yes. ${b.name.en} is one of her skills beyond her core major:\n`) +
        b.evidence.map((e) => "• " + L(e, lang)).join("\n"),
      projectIds: b.projectIds,
      actions: [{ type: "scroll", target: "gold" }],
    }, "beyond_skill");
  }

  // 2) A skill was named → yes + the works where it shows.
  const provenSkill = ents.skills.find((s) => bySkill(s.id).length);
  if (!provenSkill && ents.skills.length) ents.learning.unshift({ name: skillName(ents.skills[0], lang), aliases: [] });
  if (provenSkill && has(FILTER_WORDS)) {
    const works = bySkill(provenSkill.id);
    return reply({
      text: lang === "ar"
        ? `تفضّل، هذه أعمالها في ${skillName(provenSkill, lang)}: ${list(works.map((p) => p.name.ar), lang)}.`
        : `Here is her ${provenSkill.name} work: ${list(works.map((p) => p.name.en), lang)}.`,
      projectIds: works.map((p) => p.id),
      actions: [{ type: "filter", value: provenSkill.id }],
    }, "filter");
  }
  if (provenSkill) {
    const s = provenSkill;
    const works = bySkill(s.id);
    return reply({
      text: lang === "ar"
        ? `نعم، تتقن ${skillName(s, lang)}، ويظهر ذلك في: ${list(works.map((p) => p.name.ar), lang)}.`
        : `Yes, ${s.name}. You can see it in: ${list(works.map((p) => p.name.en), lang)}.`,
      projectIds: works.map((p) => p.id),
      actions: [{ type: "filter", value: s.id }],
    }, "skill");
  }

  // 3) A skill with no published work yet → honest answer.
  if (ents.learning.length) {
    const s = ents.learning[0];
    return reply({
      text: lang === "ar"
        ? `لا يوجد لديها حتى الآن عمل منشور في ${s.name}. إن كانت هذه المهارة مهمة للدور الذي تعرضه، يمكنك سؤالها مباشرة: ${CONTACT.email}`
        : `There's no published work in ${s.name} yet. If it matters for your role, you can ask her directly: ${CONTACT.email}`,
      projectIds: [], actions: [],
    }, "learning");
  }

  // 4) A category/field was named → list matching works.
  if (ents.cats.length && top.i.id !== "strengths") {
    const c = ents.cats[0];
    const ps = byCategory(c);
    if (has(FILTER_WORDS)) {
      return reply({
        text: (lang === "ar" ? `تفضّل، هذه أعمالها في مجال ${L(CATEGORIES[c].name, lang)}: ` : `Here is her work in ${L(CATEGORIES[c].name, lang)}: `) +
          list(ps.map((p) => L(p.name, lang)), lang) + ".",
        projectIds: ps.map((p) => p.id),
        actions: [{ type: "filter", value: c }],
      }, "filter");
    }
    return reply({
      text: (lang === "ar" ? `في مجال ${L(CATEGORIES[c].name, lang)} لديها: ` : `In ${L(CATEGORIES[c].name, lang)} she has: `) +
        list(ps.map((p) => L(p.name, lang)), lang) + ".",
      projectIds: ps.map((p) => p.id),
      actions: [{ type: "filter", value: c }],
    }, "category");
  }

  // 5) Any remaining intent with a score.
  if (top.s >= 0.6) return reply(top.i.answer(ctx), top.i.id);

  // 6) Honest fallback — never invent.
  return reply({
    text: lang === "ar"
      ? `لا تتوفر لديّ هذه المعلومة في ملف رغد. يمكنك سؤالها مباشرة عبر ${CONTACT.email}، أو جرّب: «ما مهاراتها؟» أو «اعرض أعمالها في البيانات».`
      : `I don't have that in Raghd's portfolio. You can ask her directly at ${CONTACT.email}, or try: “What are her skills?” or “Show me her data work.”`,
    projectIds: [], actions: [{ type: "scroll", target: "contact" }],
  }, "fallback", false);
}

export const SUGGESTIONS: Record<Lang, string[]> = {
  ar: ["ما أبرز نقاط قوتها؟", "أرني لوحات البيانات", "ما المنصات التي بنتها؟", "ماذا اكتشفت في مبيعات الورد؟", "ما مهاراتها من خارج التخصص؟", "حمّل السيرة"],
  en: ["What are her key strengths?", "Show me her dashboards", "What platforms has she built?", "What did she find in the rose sales?", "Skills beyond her major?", "Download CV"],
};

/** Result of recruiter mode. No percentage and no list of what's missing: only what matches, with the proof. */
export interface JobMatch {
  lang: Lang;
  text: string;
  skills: { id: string; name: string; projectIds: string[] }[];
  projectIds: string[];       // the works that prove them (cards), at most 6
  field: Category | null;     // with no match: the closest field of her work
  actions: Action[];          // download the CV, write to her
}

const MAX_JOB_TEXT = 6000;

/** How Arabic counts skills: 1 مهارةً واحدة, 2 مهارتين, 3–10 مهارات, 11+ مهارة. */
const arSkills = (n: number) => (n === 1 ? "مهارةً واحدة" : n === 2 ? "مهارتين" : n <= 10 ? `${n} مهارات` : `${n} مهارة`);

/** Compares a job or internship description with her skills, locally (nothing is sent anywhere). */
export function matchJob(description: string, forceLang?: Lang): JobMatch {
  const raw = (description || "").slice(0, MAX_JOB_TEXT);
  const lang: Lang = forceLang ?? (isArabic(raw) ? "ar" : "en");
  const q = normalize(raw), t = tokens(raw);
  const hit = (k: string) => hasKeyword(q, t, k);
  const actions: Action[] = [
    { type: "download", href: CV_HREF },
    { type: "link", kind: "email", href: `mailto:${CONTACT.email}` },
  ];

  // Her skills with published work, then the golden points (each with its evidence).
  const owned = [
    ...SKILLS.filter((sk) => bySkill(sk.id).length).map((sk) => ({ id: sk.id, name: skillName(sk, lang), projectIds: bySkill(sk.id).map((p) => p.id) })),
    ...BEYOND.map((b) => ({ id: b.id, name: L(b.name, lang), projectIds: b.projectIds })),
  ];
  const skills = owned.filter((sk) => (JOB_SYNONYMS[sk.id] ?? []).some(hit));

  if (skills.length) {
    const projectIds = [...new Set(skills.flatMap((x) => x.projectIds))].slice(0, 6);
    const lines = skills.map((x) => {
      const works = x.projectIds.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean).map((p) => L(p!.name, lang));
      return `• ${x.name}${works.length ? (lang === "ar" ? `: ${list(works, lang)}` : `: ${list(works, lang)}`) : ""}`;
    });
    const head = lang === "ar"
      ? `وجدتُ في الوصف ${arSkills(skills.length)} تمتلكها رغد، ومعها الأعمال التي تظهر فيها:`
      : `I found ${skills.length} skill${skills.length === 1 ? "" : "s"} in the description that Raghd has, with the work where each one shows:`;
    return { lang, text: [head, ...lines].join("\n"), skills, projectIds, field: null, actions };
  }

  // Nothing matched directly: her closest field, by the field words in the description.
  const scored = (Object.keys(CATEGORIES) as Category[])
    .map((c) => ({ c, n: CATEGORIES[c].keywords.filter(hit).length }))
    .sort((a, b) => b.n - a.n);
  const field = scored[0].n ? scored[0].c : "dashboards";
  const ps = byCategory(field);
  return {
    lang,
    text: lang === "ar"
      ? `لم أجد تطابقًا مباشرًا، لكن هذه أقرب أعمالها لمجال الوظيفة: ${L(CATEGORIES[field].name, lang)}.`
      : `I couldn't find a direct match, but these are her works closest to the role: ${L(CATEGORIES[field].name, lang)}.`,
    skills: [],
    projectIds: ps.map((p) => p.id),
    field,
    actions,
  };
}

// ── Goals: a task the visitor gives Sana, checked before the intents above ──────────────────────
// A goal is a request to get something done («أبحث عن متدربة محللة بيانات», «جهّزي لي ملخصًا عنها»). Sana then
// writes a plan and carries it out on the page (src/lib/tasks.ts). A pasted job description (25 words or more)
// is a recruiting goal for the role it describes. Any other question goes to ask() exactly as before.

export type Goal = "recruit_for_role" | "brief_for_manager" | "fit_check" | "interview_request" | "explore_interest";

export interface GoalHit {
  goal: Goal;
  role: RoleId | null; // null: Sana asks «لأي وظيفة أو مجال؟» first (not for a brief, which can go without one)
  lang: Lang;
  jd?: string;         // the pasted job description
  skills?: string[];   // the skills found in it (matchJob)
}

/** Phrases per goal (normalized, dialect included), checked in this order: the most specific first. */
const GOAL_WORDS: [Goal, string[]][] = [
  ["interview_request", ["مقابله", "نقابلها", "اقابلها", "نقابل رغد", "احجز موعد", "حجز موعد", "لفرصه", "interview", "schedule a call", "book a call", "set up a call", "meet her", "meeting with her"]],
  ["fit_check", ["هل تناسب", "هل هي مناسبه", "هل رغد مناسبه", "تناسب وظيفه", "تناسب دور", "مناسبه لوظيفه", "مناسبه لدور", "تصلح لوظيفه", "تنفع لوظيفه", "تصلح ل", "تنفع ل", "a fit for", "good fit", "right fit", "is she a fit", "is she fit", "suitable for", "does she fit", "would she fit"]],
  ["brief_for_manager", ["ملخص", "لخص", "لخصي", "لمديري", "مديري", "لمديرتي", "مديرتي", "ارسلها لمدير", "summarize", "summarise", "summary", "brief", "one pager", "for my manager", "my boss"]],
  ["recruit_for_role", ["ابحث عن متدرب", "نبحث عن متدرب", "ادور متدرب", "ندور متدرب", "ادور على متدرب", "ندور على متدرب", "ابي متدرب", "نبي متدرب", "نحتاج متدرب", "احتاج متدرب", "مطلوب متدرب", "نوظف", "عندنا فرصه", "لدينا فرصه", "عندنا وظيفه", "لدينا وظيفه", "فرصه تدريب", "وظيفه شاغره", "hiring", "recruiting", "looking for an intern", "looking for interns", "need an intern", "vacancy", "internship opening", "intern position"]],
];
/** Looking for someone, with a role named: a recruiting goal too («ندور محلل بيانات», "looking for a data analyst"). */
const SEEK_WORDS = ["ابحث عن", "نبحث عن", "ندور", "ادور", "نبي", "احتاج", "نحتاج", "looking for", "we need", "need a"];
const JD_WORDS = 25;

/** The goal in a message, with its role if one is named; null for an ordinary question. */
export function detectGoal(text: string, forceLang?: Lang): GoalHit | null {
  const raw = (text || "").slice(0, MAX_JOB_TEXT);
  const lang: Lang = forceLang ?? (isArabic(raw) ? "ar" : "en");
  const q = normalize(raw), t = tokens(raw);
  const has = (ws: string[]) => ws.some((w) => hasKeyword(q, t, w));
  if (q.split(" ").length >= JD_WORDS) {
    const skills = matchJob(raw, lang).skills.map((x) => x.id);
    return { goal: "recruit_for_role", role: roleFromJD(raw, skills)?.id ?? null, lang, jd: raw, skills };
  }
  const role = detectRole(raw)?.id ?? null;
  for (const [goal, words] of GOAL_WORDS) if (has(words)) return { goal, role, lang };
  if (role && has(SEEK_WORDS)) return { goal: "recruit_for_role", role, lang };
  return null;
}

/** The one question Sana asks when the goal is clear but the role is not, with the roles as text choices. */
export const ROLE_QUESTION: Record<Lang, string> = { ar: "لأي وظيفة أو مجال؟", en: "For which role or field?" };

/** A goal first; otherwise the ordinary answer. */
export type Routed = { kind: "goal"; hit: GoalHit } | { kind: "reply"; reply: AgentReply };
export function route(text: string, forceLang?: Lang): Routed {
  const hit = detectGoal(text, forceLang);
  return hit ? { kind: "goal", hit } : { kind: "reply", reply: ask(text, forceLang) };
}

// ── Memory: once the visitor has named a role, answers that benefit from it say so ─────────────

const ROLE_AWARE = new Set(["strengths", "skills_overview", "projects_overview", "coop", "about", "education", "cv", "greeting"]);

/** The answer, with one line for the role the visitor named earlier («لوظيفة محلل البيانات التي ذكرتها…»)
 * and that role's works first; unchanged when no role is known or the answer has nothing to do with it. */
export function withRole(r: AgentReply, roleId: RoleId | null): AgentReply {
  const role = roleById(roleId);
  if (!role || !ROLE_AWARE.has(r.intent)) return r;
  const names = role.works.map((id) => PROJECTS.find((p) => p.id === id)!.name[r.lang]);
  const line = r.lang === "ar" ? `${role.ref.ar}، أقرب أعمالها إليها: ${list(names, "ar")}.` : `${role.ref.en}, her closest work is ${list(names, "en")}.`;
  return { ...r, text: `${r.text}\n\n${line}`, projectIds: [...new Set([...role.works, ...r.projectIds])] };
}
