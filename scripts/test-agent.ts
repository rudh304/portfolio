import { ask, detectGoal, matchJob, ROLE_QUESTION, route, SUGGESTIONS, withRole, type Goal } from "../src/agent/engine";
import { BEYOND, CASE_STUDIES, CONTACT, PROFILE, PROJECTS, SKILLS, STRENGTHS, type Action } from "../src/agent/knowledge";
import { detectRole, provenSkill, roleForField, ROLES, type RoleId } from "../src/agent/roles";
import { briefFromSlug, briefSlug, buildBrief, draftEmail, mailtoLink } from "../src/agent/tools";
import { WORKS } from "../src/data/projects";
import { QUICK_COMMANDS } from "../src/data/commands";
import { parseCommand } from "../src/lib/commands";
import { dayPart, type DayPart } from "../src/lib/greeting";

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

// ── 4. V6: goals, the candidate brief, the interview draft ──
console.log("\n── goals ──");
type GoalCheck = { q: string; goal: Goal; role: RoleId | null; lang?: "ar" | "en" };
const GOALS: GoalCheck[] = [
  // recruit_for_role: MSA, dialect, English
  { q: "أبحث عن متدربة محللة بيانات", goal: "recruit_for_role", role: "data-analyst" },
  { q: "عندنا فرصة تدريب في الأمن السيبراني", goal: "recruit_for_role", role: "security-risk" },
  { q: "we're hiring a data analyst intern", goal: "recruit_for_role", role: "data-analyst", lang: "en" },
  // brief_for_manager
  { q: "أعدّي ملخصًا مهنيًا عنها", goal: "brief_for_manager", role: null },
  { q: "أبي أرسلها لمديري", goal: "brief_for_manager", role: null },
  { q: "summarize her for my manager", goal: "brief_for_manager", role: null, lang: "en" },
  // fit_check
  { q: "هل تناسب وظيفة محلل نظم؟", goal: "fit_check", role: "systems-analyst" },
  { q: "تنفع لوظيفة مطور ويب؟", goal: "fit_check", role: "web-developer" },
  { q: "is she a fit for a project coordinator role?", goal: "fit_check", role: "project-management", lang: "en" },
  // interview_request
  { q: "أرغب في حجز مقابلة معها", goal: "interview_request", role: null },
  { q: "كيف أتواصل معها لفرصة؟", goal: "interview_request", role: null },
  { q: "I'd like to interview her", goal: "interview_request", role: null, lang: "en" },
  // the menu's tasks and the «كلّفني بمهمة» choices, as they are sent
  { q: "أبحث عن متدربة لوظيفة…", goal: "recruit_for_role", role: null },
  { q: "جهّزي ملخصًا عنها", goal: "brief_for_manager", role: null },
  { q: "هل تناسب وظيفة…؟", goal: "fit_check", role: null },
  { q: "اطلب مقابلة", goal: "interview_request", role: null },
  { q: "I'm looking for an intern for a role…", goal: "recruit_for_role", role: null, lang: "en" },
  { q: "Prepare a summary of her", goal: "brief_for_manager", role: null, lang: "en" },
  { q: "Is she a fit for a role…?", goal: "fit_check", role: null, lang: "en" },
  { q: "Request an interview", goal: "interview_request", role: null, lang: "en" },
];
for (const g of GOALS) {
  const hit = detectGoal(g.q);
  const problems: string[] = [];
  if (!hit) problems.push("no goal");
  else {
    if (hit.goal !== g.goal) problems.push(`goal ${hit.goal} ≠ ${g.goal}`);
    if (hit.role !== g.role) problems.push(`role ${hit.role} ≠ ${g.role}`);
    if (hit.lang !== (g.lang ?? "ar")) problems.push(`lang ${hit.lang}`);
  }
  console.log(`${problems.length ? "✗" : "✓"} ${g.q}  →  ${hit ? `${hit.goal} · ${hit.role ?? "بلا دور"}` : "-"}${problems.length ? "   ← " + problems.join("; ") : ""}`);
  if (problems.length) failed++;
}

// A goal with no role: Sana asks the one role question (src/lib/tasks.ts → startGoal), in both languages, with
// every role as a choice; and a role typed in reply is understood.
{
  const hit = detectGoal("أبحث عن متدربة");
  const asks = !!hit && hit.role === null && hit.goal !== "brief_for_manager";
  const typed = ROLES.every((r) => detectRole(r.name.ar)?.id === r.id && detectRole(r.name.en)?.id === r.id);
  const ok = asks && ROLE_QUESTION.ar === "لأي وظيفة أو مجال؟" && !!ROLE_QUESTION.en && typed;
  console.log(`${ok ? "✓" : "✗"} goal with no role → «${ROLE_QUESTION.ar}» with ${ROLES.length} choices, each understood when typed`);
  if (!ok) failed++;
}

// Three pasted job descriptions: a recruiting goal for the role each describes, with the skills found.
for (const j of JOBS) {
  const hit = detectGoal(j.text);
  const want: RoleId = j.name === "Data analyst" ? "data-analyst" : j.name === "Web developer" ? "web-developer" : "systems-analyst";
  const ok = hit?.goal === "recruit_for_role" && hit.role === want && !!hit.jd && j.skills.every((k) => hit.skills?.includes(k));
  console.log(`${ok ? "✓" : "✗"} pasted job description «${j.name}» → ${hit?.goal} · ${hit?.role} · ${hit?.skills?.length ?? 0} skills`);
  if (!ok) failed++;
}

// Every earlier question still goes to the intents, with the same answer as before.
{
  const old = [...qs, ...CHECKS.map((c) => c.q), ...followUps, ...QUICK_COMMANDS.ar, ...QUICK_COMMANDS.en];
  const taken = old.filter((q) => detectGoal(q) !== null);
  const same = old.every((q) => {
    const r = route(q);
    return r.kind === "reply" && r.reply.text === ask(q).text && withRole(ask(q), null).text === ask(q).text;
  });
  const ok = taken.length === 0 && same;
  console.log(`${ok ? "✓" : "✗"} ${old.length} earlier questions still answered as before${taken.length ? "   ← taken as goals: " + taken.join(" | ") : ""}`);
  if (!ok) failed++;
}

// The candidate brief: only what knowledge.ts says, for every role (and the summary), in both languages.
console.log("\n── candidate brief ──");
{
  const KNOWN = JSON.stringify({ PROJECTS, SKILLS, BEYOND, PROFILE, CONTACT, CASE_STUDIES, STRENGTHS, ROLES }) + JSON.stringify(WORKS.map((w) => w.url));
  const plain = (s: string) => s.replace(/\*\*/g, "");
  const day = new Date(2026, 11, 16);
  for (const lang of ["ar", "en"] as const) {
    for (const role of [...ROLES.map((r) => r.id), null] as (RoleId | null)[]) {
      const b = buildBrief({ role }, lang, day);
      const problems: string[] = [];
      const proven = ROLES.flatMap((r) => r.skills).map(provenSkill).filter((x) => x !== null).map((x) => x!.name[lang]);
      for (const s of b.skills) if (!proven.includes(s)) problems.push(`skill «${s}» without evidence`);
      for (const w of b.works) {
        const p = PROJECTS.find((x) => x.id === w.id);
        if (!p || p.name[lang] !== w.name) problems.push(`work ${w.id}`);
        if (p && !plain(p.summary[lang]).replace(/\s*\([^)]*\)/g, "").startsWith(w.line.replace(/\.$/, ""))) problems.push(`line of ${w.id} not from its summary`);
        if (!KNOWN.includes(w.url) && w.url !== `${CONTACT.site}/#work-${w.id}`) problems.push(`url ${w.url}`);
      }
      for (const c of b.certificates) if (!PROFILE.certificates.some((x) => x[lang] === c)) problems.push("certificate");
      if (b.finding && !CASE_STUDIES.some((c) => plain(c.steps[2].text[lang]).startsWith(b.finding!))) problems.push("finding");
      if (b.availability !== PROFILE.coop[lang]) problems.push("availability");
      if (b.contact.email !== CONTACT.email || b.contact.linkedin !== CONTACT.linkedin) problems.push("contact");
      if (b.skills.some((s) => /sql/i.test(s))) problems.push("lists SQL (no published work)");
      // Every number in it (outside the date) is one knowledge.ts has.
      const text = [b.title, b.availability, ...b.why, ...b.skills, ...b.works.flatMap((w) => [w.name, w.line]), b.finding ?? "", ...b.certificates].join(" ");
      for (const n of text.match(/\d+(?:[.,/]\d+)*/g) ?? []) if (!KNOWN.includes(n)) problems.push(`number ${n} not in knowledge.ts`);
      if (lang === "ar" && DIALECT.test(text)) problems.push("dialect");
      console.log(`${problems.length ? "✗" : "✓"} ${lang} ${role ?? "summary"}: ${b.skills.length} skills, ${b.works.length} works${problems.length ? "   ← " + problems.join("; ") : ""}`);
      if (problems.length) failed++;
    }
  }
  // Every role has a fixed link that opens its brief again.
  const links = [...ROLES.map((r) => r.id), null].every((r) => {
    const c = briefFromSlug(briefSlug(r as RoleId | null));
    return c !== null && c.role === r;
  });
  console.log(`${links ? "✓" : "✗"} each brief has a fixed link (#brief-<role>, #brief-summary)`);
  if (!links) failed++;
}

// The interview draft: subject and body as asked, and a mailto: link that encodes them exactly.
console.log("\n── interview draft ──");
const DRAFTS: { lang: "ar" | "en"; name?: string; org?: string; job?: string; role: RoleId | null }[] = [
  { lang: "ar", name: "سارة العتيبي", org: "شركة الأفق", job: "محلل بيانات", role: "data-analyst" },
  { lang: "en", name: "Sam Lee", org: "Acme & Sons", job: "Data analyst", role: "data-analyst" },
  { lang: "ar", role: null }, // every question skipped
];
for (const c of DRAFTS) {
  const link = `${CONTACT.site}/#brief-${briefSlug(c.role)}`;
  const d = draftEmail({ ...c, link });
  const href = mailtoLink(d);
  const u = new URL(href);
  const problems: string[] = [];
  if (u.protocol !== "mailto:" || u.pathname !== CONTACT.email) problems.push("address");
  if (u.searchParams.get("subject") !== d.subject) problems.push("subject not encoded exactly");
  if (u.searchParams.get("body") !== d.body.replace(/\n/g, "\r\n")) problems.push("body not encoded exactly");
  if (/[\s+]/.test(href.split("?")[1])) problems.push("raw space, line break or + in the query");
  if (!href.includes("%0D%0A")) problems.push("line breaks not CRLF");
  if (c.lang === "ar" && c.org && d.subject !== `فرصة تدريب تعاوني: ${c.job} – ${c.org}`) problems.push(`subject «${d.subject}»`);
  if (!c.org && !c.job && d.subject !== "فرصة تدريب تعاوني") problems.push(`subject when skipped «${d.subject}»`);
  if (!d.body.includes(link)) problems.push("no brief link");
  if (/تم الإرسال|أُرسلت|sent it/i.test(d.body)) problems.push("claims it was sent");
  if (c.lang === "ar" && DIALECT.test(d.body)) problems.push("dialect");
  console.log(`${problems.length ? "✗" : "✓"} ${c.lang} ${c.name ?? "(all skipped)"}: «${d.subject}»${problems.length ? "   ← " + problems.join("; ") : ""}`);
  if (problems.length) failed++;
}

// Memory: an answer names the role the visitor gave earlier; nothing changes without one.
{
  const r = withRole(ask("ما أبرز نقاط قوتها؟"), "data-analyst");
  const ok = /لوظيفة محلل البيانات التي ذكرتها/.test(r.text) && r.projectIds[0] === "taif-rose" && withRole(ask("ما أبرز نقاط قوتها؟"), null).text === ask("ما أبرز نقاط قوتها؟").text;
  console.log(`${ok ? "✓" : "✗"} memory: «لوظيفة محلل البيانات التي ذكرتها…»`);
  if (!ok) failed++;
  const fields = (["dashboards", "systems", "web", "security"] as const).every((f) => roleForField(f));
  console.log(`${fields ? "✓" : "✗"} each field of her work (but AI) leads to a role for Sana's offer`);
  if (!fields) failed++;
}

// The intro's greeting: morning from 00:00 to 11:59 on the visitor's clock, evening from 12:00 to 23:59.
{
  const cases: [number, DayPart][] = [[0, "morning"], [1, "morning"], [3, "morning"], [11, "morning"], [12, "evening"], [23, "evening"]];
  const wrong = cases.filter(([h, want]) => dayPart(h) !== want);
  console.log(`${wrong.length ? "✗" : "✓"} greeting by the hour: ${cases.map(([h]) => `${h}→${dayPart(h)}`).join(", ")}`);
  if (wrong.length) failed++;
}

console.log(failed ? `\n${failed} problem(s)` : `\n✓ all ${CHECKS.length} checked questions and ${GOALS.length} goals understood correctly, all Arabic replies in Modern Standard Arabic`);
if (failed) process.exit(1);
