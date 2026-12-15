import { ask, SUGGESTIONS } from "../src/agent";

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
type Check = { q: string; intent: string; card?: string; lang?: "ar" | "en" };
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

console.log(failed ? `\n${failed} problem(s)` : `\n✓ all ${CHECKS.length} checked questions answered correctly, all Arabic replies in Modern Standard Arabic`);
if (failed) process.exit(1);
