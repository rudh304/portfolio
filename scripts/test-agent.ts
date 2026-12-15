import { ask, matchJob, SUGGESTIONS } from "../src/agent/engine";
import type { Action } from "../src/agent/knowledge";
import { QUICK_COMMANDS } from "../src/data/commands";
import { parseCommand } from "../src/lib/commands";

// ── 1. Broad sample (printed for review) ───────────────────
const qs = [
 ...SUGGESTIONS.ar, ...SUGGESTIONS.en,
 "ليش رغد مناسبة لتدريب تعاوني؟","هل عندها خبرة في باور بي اي؟","تعرف بايثون؟","وش سوت في الورد الطائفي؟","كيف اتواصل معها","متى تقدر تبدأ التدريب؟",
 "وش معدلها","عندها شغل في الأمن السيبراني؟","هل تعرف تبرمج مواقع؟","كم راتبها المتوقع؟","السلام عليكم","تعرف تكتب محتوى؟","هل تصمم؟",
 "هل تجيد التقديم والإلقاء؟","وش هواياتها","Does she know SQL?","Where does she live?","Can she write content?","Is she a designer?","Take me to contact",
 "عطني نبذة عنها","وش مشاريعها","هل تعرف BPMN","ودني لقسم المهارات","وش قصة الشعار؟","What does her logo mean?","افتح النقاط الذهبية",
];
let fallbacks = 0;
for (const q of qs){const r=ask(q); if(!r.confident) fallbacks++; console.log(`\nQ: ${q}\n[${r.intent}${r.confident?'':' ✗'}] ${r.text.split('\n').slice(0,2).join(' / ').slice(0,170)}\n   cards=${r.projectIds.join(',')} actions=${JSON.stringify(r.actions)}`);}
console.log(`\n${qs.length} questions, ${fallbacks} honest fallbacks`);

// ── 2. Checked: 5 in Modern Standard Arabic, 5 in Saudi dialect ──
type Check = { q: string; intent: string; card?: string; lang?: "ar" | "en"; action?: Action["type"]; auto?: boolean; says?: RegExp };
const CHECKS: Check[] = [
  // الفصحى
  { q: "ما أبرز نقاط قوتها؟", intent: "strengths" },
  { q: "هل لديها خبرة في Power BI؟", intent: "skill", card: "ai-journey" },
  { q: "كيف يمكنني التواصل معها؟", intent: "contact" },
  { q: "ما معدلها الدراسي؟", intent: "education" },
  { q: "اعرض مشاريعها في أمن المعلومات", intent: "skill", card: "rasin-center" },
  // اللهجة
  { q: "وش أبرز نقاط قوتها؟", intent: "strengths" },
  { q: "عندها خبرة في باور بي اي؟", intent: "skill", card: "taif-rose" },
  { q: "ودني لقسم الشهادات", intent: "section" },
  { q: "وش سوت في الورد الطائفي؟", intent: "project", card: "taif-rose" },
  { q: "متى تقدر تبدأ التدريب التعاوني؟", intent: "coop" },
  // v3 additions: case study and Sana herself
  { q: "ماذا اكتشفت في مبيعات الورد؟", intent: "case_study", card: "taif-rose" },
  { q: "وش طلع معها في سجل مخاطر رصين؟", intent: "case_study", card: "rasin-center" },
  { q: "من أنتِ؟", intent: "about_sana" },
  { q: "What did she find in the rose sales?", intent: "case_study", card: "taif-rose", lang: "en" },
  // v4: Sana about herself — MSA, dialect, English
  { q: "لماذا اسمك سَنا؟", intent: "about_sana" },
  { q: "ليش اسمك سَنا؟", intent: "about_sana" },
  { q: "وش فكرتك؟", intent: "about_sana" },
  { q: "من وين جات الفكرة؟", intent: "about_sana" },
  { q: "Who are you?", intent: "about_sana", lang: "en" },
  { q: "Why Sana?", intent: "about_sana", lang: "en" },
  // v4: tour, filter, copy and other direct actions (run at once)
  { q: "خذني في جولة", intent: "tour", action: "tour", auto: true },
  { q: "عرّفيني على الموقع", intent: "tour", action: "tour", auto: true },
  { q: "Take me on a tour", intent: "tour", action: "tour", auto: true, lang: "en" },
  { q: "أعمال Power BI فقط", intent: "filter", action: "filter", auto: true, card: "taif-rose" },
  { q: "بس مشاريع الأمن", intent: "filter", action: "filter", auto: true, card: "rasin-center" },
  { q: "Only Power BI work", intent: "filter", action: "filter", auto: true, card: "ai-journey", lang: "en" },
  { q: "انسخ الإيميل", intent: "copy_email", action: "copy", auto: true },
  { q: "Copy her email", intent: "copy_email", action: "copy", auto: true, lang: "en" },
  { q: "عندي وصف وظيفة", intent: "jobmatch", action: "match", auto: true },
  { q: "افتح بوصلة", intent: "open_work", action: "open", auto: true, card: "bosla" },
  { q: "افتح دراسة حالة الورد", intent: "open_case", action: "case", auto: true, card: "taif-rose" },
  { q: "كيف أتواصل معها؟", intent: "contact", action: "link", auto: false },
  // v5: the data science certificate
  { q: "ما شهاداتها؟", intent: "certificates", says: /مقدمة في علم البيانات/ },
  { q: "عندها شهادة في علم البيانات؟", intent: "certificates", says: /^نعم، لديها شهادة «مقدمة في علم البيانات»/ },
  { q: "data science certificate", intent: "certificates", lang: "en", says: /^Yes\. She has an Introduction to Data Science certificate/ },
];

// Replies must be in Modern Standard Arabic, and never use removed wording.
const DIALECT = /(^|[\s«(])(وش|اللي|هذي|تبي|تقدر|عندها|ما عندي|للحين|وريني|تلقى|هال\S+|شغلها|يبي|ابي)(?=[\s،.؟!»)]|$)/;
const REMOVED = /(قيد التعلم|قيد التعلّم|القيم الخارجة|شاذ|وأحكي كقاصّة|دور رغد|Raghd.s role|مشروع جماعي|عمل فردي|طالبات\)|team project|حللت 850|850 نموذج ذكاء اصطناعي حللته|analysis of 850)/i;

let failed = 0;
console.log("\n── checked questions ──");
for (const c of CHECKS) {
  const r = ask(c.q);
  const problems: string[] = [];
  if (r.intent !== c.intent) problems.push(`intent ${r.intent} ≠ ${c.intent}`);
  if (!r.confident) problems.push("fallback");
  if (c.card && !r.projectIds.includes(c.card)) problems.push(`missing card ${c.card}`);
  if (r.lang !== (c.lang ?? "ar")) problems.push(`replied in ${r.lang}`);
  if (c.action && !r.actions.some((a) => a.type === c.action)) problems.push(`no ${c.action} action`);
  if (c.auto !== undefined && r.auto !== c.auto) problems.push(`auto ${r.auto} ≠ ${c.auto}`);
  if (r.followUps.length !== 2) problems.push(`${r.followUps.length} follow-ups`);
  if (c.says && !c.says.test(r.text)) problems.push(`reply lacks ${c.says}`);
  const d = r.text.match(DIALECT);
  if (d) problems.push(`dialect word «${d[2]}» in reply`);
  if (REMOVED.test(r.text)) problems.push("removed wording in reply");
  console.log(`${problems.length ? "✗" : "✓"} ${c.q}  →  [${r.intent}] ${r.text.split("\n")[0].slice(0, 90)}${problems.length ? "   ← " + problems.join("; ") : ""}`);
  if (problems.length) failed++;
}

// Every reply in the broad sample: Arabic ones dialect-free, none with removed wording.
for (const q of [...qs, ...CHECKS.map((c) => c.q)]) {
  const r = ask(q);
  const d = r.lang === "ar" ? r.text.match(DIALECT) : null;
  if (d || REMOVED.test(r.text)) {
    console.log(`✗ reply to «${q}» contains ${d ? `«${d[2]}»` : "removed wording"}`);
    failed++;
  }
}

// Sana about herself: «مستلهمة من», never part of any initiative or body; she understands dialect.
for (const lang of ["ar", "en"] as const) {
  const t = ask(lang === "ar" ? "من أنتِ؟" : "Who are you?").text;
  const ok = lang === "ar"
    ? /مستلهمة من/.test(t) && /اللهجة/.test(t) && !/(جزء من|تابعة|ضمن مبادرة)/.test(t)
    : /inspired by/i.test(t) && /dialect/i.test(t) && !/(part of|belongs to|official)/i.test(t);
  if (!ok) { console.log(`✗ about_sana (${lang}) wording`); failed++; }
}

// Every follow-up question is itself answered (no fallback).
console.log("\n── follow-ups ──");
const followUps = new Set<string>();
for (const q of [...qs, ...CHECKS.map((c) => c.q)]) for (const f of ask(q).followUps) followUps.add(f);
for (const f of followUps) {
  const r = ask(f);
  if (!r.confident) { console.log(`✗ follow-up «${f}» falls back`); failed++; }
  // The tour and recruiter mode have their own buttons in the panel: no follow-up repeats them.
  if (r.intent === "tour" || r.intent === "jobmatch") { console.log(`✗ follow-up «${f}» repeats a panel button (${r.intent})`); failed++; }
}
console.log(`✓ ${followUps.size} follow-up questions checked`);

// Quick commands are plain words: each is a known command or a request Sana runs at once.
for (const lang of ["ar", "en"] as const) {
  for (const q of QUICK_COMMANDS[lang]) {
    const ok = parseCommand(q) !== null || ask(q).auto;
    if (!ok || /:/.test(q)) { console.log(`✗ quick command «${q}» does not run directly`); failed++; }
  }
}
console.log(`✓ ${QUICK_COMMANDS.ar.length + QUICK_COMMANDS.en.length} quick commands run directly`);

// ── 3. Recruiter mode: three job descriptions ──
console.log("\n── job matching ──");
const JOBS: { name: string; lang: "ar" | "en"; text: string; skills: string[]; cards: string[] }[] = [
  {
    name: "Data analyst",
    lang: "en",
    text: `Data Analyst Intern. You will build dashboards in Power BI, prepare and clean data with Power Query, write DAX measures,
      and maintain Excel reports for management. Strong data visualization and presentation skills are a plus. SQL is nice to have.`,
    skills: ["powerbi", "powerquery", "dax", "excel", "dataviz", "presenting"],
    cards: ["taif-rose", "ai-journey"],
  },
  {
    name: "محلل نظم",
    lang: "ar",
    text: `مطلوب متدرب/ة محلل نظم: جمع المتطلبات من أصحاب المصلحة وتحليلها، ونمذجة العمليات بـ BPMN، ورسم مخططات UML وحالات الاستخدام،
      وتصميم قواعد البيانات، والمشاركة في إدارة المشاريع وتقييم المخاطر.`,
    skills: ["requirements", "bpmn", "uml", "database", "pm", "risk"],
    cards: ["jarir-loyalty", "sanadak", "rasin-center"],
  },
  {
    name: "Web developer",
    lang: "en",
    text: `Junior Front-end Web Developer: HTML, CSS and JavaScript, React is a plus. You will turn Figma designs into accessible,
      responsive interfaces with a strong eye for UI/UX.`,
    skills: ["web", "uiux"],
    cards: ["under-the-light", "bi-order", "rasin-night"],
  },
];
for (const j of JOBS) {
  const m = matchJob(j.text, j.lang);
  const ids = m.skills.map((x) => x.id);
  const problems: string[] = [];
  for (const k of j.skills) if (!ids.includes(k)) problems.push(`missing skill ${k}`);
  for (const c of j.cards) if (!m.projectIds.includes(c)) problems.push(`missing card ${c}`);
  if (/%|٪/.test(m.text)) problems.push("shows a percentage");
  if (/\bsql\b/i.test(m.text)) problems.push("lists SQL (no published work)");
  if (!m.actions.some((a) => a.type === "download") || !m.actions.some((a) => a.type === "link")) problems.push("no CV / email buttons");
  if (m.lang === "ar" && DIALECT.test(m.text)) problems.push("dialect in reply");
  console.log(`${problems.length ? "✗" : "✓"} ${j.name}: ${m.skills.map((x) => x.name).join(", ")} → ${m.projectIds.join(", ")}${problems.length ? "   ← " + problems.join("; ") : ""}`);
  if (problems.length) failed++;
}
{
  const m = matchJob("Barista needed for morning shifts, coffee preparation and customer service.", "en");
  const ok = m.skills.length === 0 && m.field !== null && m.projectIds.length > 0 && /closest/.test(m.text);
  console.log(`${ok ? "✓" : "✗"} no match → closest field: ${m.field} (${m.projectIds.join(", ")})`);
  if (!ok) failed++;
}

console.log(failed ? `\n${failed} problem(s)` : `\n✓ all ${CHECKS.length} checked questions answered correctly, all Arabic replies in Modern Standard Arabic`);
if (failed) process.exit(1);
