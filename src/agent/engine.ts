// «سَنا» (Sana): a local, rule-based agent. No API, no network, answers only from knowledge.ts.
// It understands Saudi dialect as well as Modern Standard Arabic and English (the keyword lists below keep
// colloquial words on purpose), but always replies in Modern Standard Arabic (or English). Sana speaks of herself
// in the first person and of Raghd in the third person.

import { hasKeyword, isArabic, normalize, tokens } from "./normalize";
import {
  type Action, type Bi, type Category, type Lang, type Project,
  BEYOND, CASE_STUDIES, CATEGORIES, CONTACT, CV_HREF, LEARNING_SKILLS, PROFILE, PROJECTS, SANA, SECTIONS, SKILLS,
} from "./knowledge";

export interface AgentReply {
  lang: Lang;
  text: string;              // plain text, may contain line breaks
  projectIds: string[];      // cards to show under the answer
  actions: Action[];         // page actions the UI may run (filter, open, scroll, download)
  intent: string;            // which rule answered (for debugging and tests)
  confident: boolean;        // false = fallback answer
}

type Ctx = { q: string; t: string[]; lang: Lang };

interface Intent {
  id: string;
  keywords: string[];
  weight?: number;
  answer: (ctx: Ctx) => Omit<AgentReply, "lang" | "intent" | "confident">;
}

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
        ? `أهلًا بك! ${SANA.line.ar} اسألني عن ${PROFILE.name.ar}: نقاط قوتها أو أعمالها، أو اطلب مني فتح أي قسم.`
        : `Hi! ${SANA.line.en} Ask me about ${PROFILE.name.en}: her strengths or her work, or ask me to open any section.`,
      projectIds: [], actions: [],
    }),
  },
  {
    id: "sana",
    keywords: SANA.aliases,
    weight: 2,
    answer: ({ lang }) => ({
      text: lang === "ar"
        ? `${SANA.line.ar} أعرف ملف ${PROFILE.name.ar} كاملًا، وأجيب منه وحده: أعمالها ومهاراتها وشهاداتها وطرق التواصل معها.`
        : `${SANA.line.en} I know ${PROFILE.name.en}'s portfolio and answer only from it: her work, skills, certificates, and how to reach her.`,
      projectIds: [], actions: [],
    }),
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
      projectIds: [], actions: [{ type: "scroll", target: "contact" }],
    }),
  },
  {
    id: "certificates",
    keywords: ["شهادات", "شهاده", "certificate", "certification", "دورات", "دوره", "course", "سدايا", "sdaia"],
    answer: ({ lang }) => ({
      text: (lang === "ar" ? "شهاداتها ودوراتها:\n" : "Her certificates and training:\n") + PROFILE.certificates.map((c) => "• " + L(c, lang)).join("\n"),
      projectIds: [], actions: [{ type: "scroll", target: "certs" }],
    }),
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
  const reply = (r: Omit<AgentReply, "lang" | "intent" | "confident">, intent: string, confident = true): AgentReply =>
    ({ ...r, lang, intent, confident });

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
  const entityFree = ["sana", "logo", "cv", "contact", "coop", "strengths", "beyond", "certificates", "languages", "education", "greeting", "thanks"];
  if (top.s >= 1 && entityFree.includes(top.i.id) && !(ents.projects.length && top.i.id !== "strengths")) {
    return reply(top.i.answer(ctx), top.i.id);
  }

  // 1) A specific project was named → its case study when asked what was found, else describe it.
  const asksCase = CASE_WORDS.some((w) => hasKeyword(ctx.q, ctx.t, w));
  const withCase = ents.projects.find((p) => CASE_STUDIES.some((c) => c.projectId === p.id));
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
