// Sana carries out a goal (src/agent/engine.ts → detectGoal): one sentence of what she understood, a numbered plan,
// then each step done on the page in front of the visitor, 700–900 ms apiece (at once with reduced motion). A step
// is waiting (◌), running (her petal flickers), done (✓ with a short result) or not possible (✕ with the reason,
// and she goes on). «أوقفي المهمة» stops it at any time; if the visitor scrolls the page themselves, she stops
// moving it and finishes the steps that need no scrolling. The task is one message in the conversation
// (src/lib/conversation.ts), shown in her place in the hero, in the conversation, and in the task bar
// (src/components/SanaTask.tsx) while the page moves.

import type { Goal, GoalHit } from "../agent/engine";
import { CASE_STUDIES, CATEGORIES, PROJECTS, STRENGTHS, type Category, type Lang } from "../agent/knowledge";
import { detectRole, roleById, roleCase, type Role, type RoleId } from "../agent/roles";
import { closeCaseStudy, filterWorks, highlight, inView, matchSkills, openCaseStudy, scrollToElement, briefSlug, draftEmail, type BriefCtx } from "../agent/tools";
import { answer, conv, push, patchMsg, type Msg, type TaskStep } from "./conversation";
import { flash } from "./flash";
import { closeSana, openBrief, openSana, setTourStep } from "./sana";
import { noteGoal, visitor } from "./visitor";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const beat = () => (reducedMotion() ? 0 : 700 + Math.random() * 200);

const listOf = (items: string[], lang: Lang) => {
  if (items.length <= 1) return items.join("");
  if (lang === "ar") return items.slice(0, -1).join("، ") + "، و" + items[items.length - 1];
  return items.length === 2 ? items.join(" and ") : items.slice(0, -1).join(", ") + ", and " + items[items.length - 1];
};
const workName = (id: string, lang: Lang) => PROJECTS.find((p) => p.id === id)?.name[lang] ?? id;
const CASE_SHORT: Record<string, Record<Lang, string>> = {
  "taif-rose": { ar: "الورد", en: "the rose farms" },
  "rasin-center": { ar: "رصين", en: "Rasin" },
};

/** Sana's words while she works, in the language the goal was given in. */
const COPY = {
  ar: {
    recruit: (r: Role) => `فهمتُ: ${r.seek.ar}. سأُنجز ذلك الآن:`,
    fit: (r: Role) => `فهمتُ: تريد أن تعرف هل تناسب رغد وظيفة «${r.name.ar}». سأتحقق من ذلك الآن:`,
    brief: (r: Role | null) => `فهمتُ: تحتاج ملخصًا مهنيًا عنها${r ? ` لوظيفة «${r.name.ar}»` : ""}. سأُعدّه الآن:`,
    explore: (field: string) => `فهمتُ: يهمك مجال ${field}. سأُعدّ لك ملفًا مركّزًا عليه:`,
    match: "مطابقة المهارات الأساسية للوظيفة مع ملفها",
    found: (n: number) => `وجدتُ ${n}`,
    filter: "تصفية الأعمال المرتبطة",
    filtered: (label: string) => `صفّيتُ الأعمال: ${label}`,
    all: "كل الأعمال",
    noScroll: "دون تمرير، لأنك تتصفح بنفسك",
    openCase: "فتح أقرب دراسة حالة لوظيفتك",
    caseOpened: (name: string) => `فتحتُ دراسة حالة ${name}`,
    noCase: "لا توجد دراسة حالة في هذا المجال بعد",
    strengths: "إبراز ثلاث نقاط قوة",
    pick: "اختيار ثلاثة أعمال ممثِّلة",
    showWork: "عرض الأعمال التي تظهر فيها",
    verdict: "خلاصة صادقة",
    verdictText: (n: number, works: string) => `تمتلك ${n} من المهارات الأساسية لهذه الوظيفة، وأقرب أعمالها إليها: ${works}.`,
    buildBrief: "إعداد ملف مرشّحة مخصص لك",
    buildSummary: "إعداد الملخص المهني",
    ready: "جاهز، وهو مفتوح أمامك",
    failed: "تعذّر تنفيذ هذه الخطوة",
    stop: "أوقفي المهمة",
    stopped: "أوقفتُ المهمة. يمكنك أن تكلّفني بها من جديد متى شئت.",
  },
  en: {
    recruit: (r: Role) => `Got it: ${r.seek.en}. I'll do it now:`,
    fit: (r: Role) => `Got it: you'd like to know if Raghd fits the “${r.name.en}” role. I'll check now:`,
    brief: (r: Role | null) => `Got it: you need a professional summary of her${r ? ` for the “${r.name.en}” role` : ""}. I'll prepare it now:`,
    explore: (field: string) => `Got it: ${field} interests you. I'll prepare a brief focused on it:`,
    match: "Matching the role's core skills with her profile",
    found: (n: number) => `found ${n}`,
    filter: "Filtering the related work",
    filtered: (label: string) => `filtered the work: ${label}`,
    all: "all work",
    noScroll: "without scrolling, since you're browsing yourself",
    openCase: "Opening the case study closest to your role",
    caseOpened: (name: string) => `opened the case study on ${name}`,
    noCase: "there's no case study in this field yet",
    strengths: "Picking out three strengths",
    pick: "Choosing three representative works",
    showWork: "Showing the work where they appear",
    verdict: "An honest summary",
    verdictText: (n: number, works: string) => `She has ${n} of the core skills for this role, and her closest work to it: ${works}.`,
    buildBrief: "Preparing a custom candidate brief for you",
    buildSummary: "Preparing the professional summary",
    ready: "ready, and open in front of you",
    failed: "this step couldn't run",
    stop: "Stop the task",
    stopped: "I've stopped the task. You can give it to me again any time.",
  },
};
export const taskCopy = (lang: Lang) => COPY[lang];

interface Ctx {
  lang: Lang;
  role: Role | null;
  skills?: string[]; // from a pasted job description
  manual: boolean;   // the visitor is scrolling the page themselves
}
type Out = { ok: boolean; note?: string };
interface StepDef {
  label: string;
  run: (c: Ctx) => Out | Promise<Out>;
}
interface Plan {
  intro: string;
  steps: StepDef[];
  outro?: (c: Ctx) => string | undefined;
}

/** Filters the works to the role's field and goes there, marking the given works (only what is on screen when the
 * visitor is scrolling themselves). */
function showWorks(c: Ctx, ids: string[]): string {
  const t = COPY[c.lang];
  const f = c.role?.filter ?? null;
  filterWorks(f);
  if (!c.manual) scrollToElement("#work .w-filters");
  setTimeout(() => {
    for (const id of ids) {
      const el = document.querySelector(`[data-work="${id}"]`);
      if (!c.manual || inView(el)) highlight(el);
    }
  }, reducedMotion() ? 0 : 1000);
  const label = f && f in CATEGORIES ? CATEGORIES[f as Category].name[c.lang] : t.all;
  return c.manual ? `${t.filtered(label)} (${t.noScroll})` : t.filtered(label);
}

const matchStep = (t: (typeof COPY)[Lang]): StepDef => ({
  label: t.match,
  run: (c) => ({ ok: true, note: t.found(matchSkills({ role: c.role?.id, skills: c.skills }).length) }),
});

/** The last step of a recruiting or brief task: the candidate brief, built and opened. */
const briefStep = (label: string, t: (typeof COPY)[Lang], ctx: (c: Ctx) => BriefCtx): StepDef => ({
  label,
  run: (c) => {
    closeCaseStudy();
    openBrief(ctx(c));
    return { ok: true, note: t.ready };
  },
});

function planFor(goal: Goal, lang: Lang, role: Role | null, field?: Category): Plan {
  const t = COPY[lang];
  if (goal === "fit_check" && role) {
    return {
      intro: t.fit(role),
      steps: [
        matchStep(t),
        { label: t.showWork, run: (c) => (showWorks(c, role.works), { ok: true, note: listOf(role.works.slice(0, 2).map((id) => workName(id, lang)), lang) }) },
        { label: t.verdict, run: () => ({ ok: true }) },
      ],
      outro: (c) => t.verdictText(matchSkills({ role: role.id, skills: c.skills }).length, listOf(role.works.slice(0, 2).map((id) => workName(id, lang)), lang)),
    };
  }
  if (goal === "brief_for_manager") {
    const works = (role ?? roleById("coop")!).works;
    return {
      intro: t.brief(role),
      steps: [
        { label: t.strengths, run: () => ({ ok: true, note: listOf(STRENGTHS.map((x) => x.name[lang]), lang) }) },
        { label: t.pick, run: (c) => (showWorks({ ...c, role: c.role ?? roleById("coop") }, works), { ok: true, note: listOf(works.map((id) => workName(id, lang)), lang) }) },
        briefStep(role ? t.buildBrief : t.buildSummary, t, () => ({ role: role?.id ?? null })),
      ],
    };
  }
  // recruit_for_role and explore_interest
  return {
    intro: goal === "explore_interest" && field ? t.explore(CATEGORIES[field].name[lang]) : t.recruit(role!),
    steps: [
      matchStep(t),
      { label: t.filter, run: (c) => ({ ok: true, note: showWorks(c, role!.works) }) },
      {
        label: t.openCase,
        run: async () => {
          const id = role && roleCase(role);
          if (!id || !CASE_STUDIES.some((x) => x.projectId === id)) return { ok: false, note: t.noCase };
          openCaseStudy(id);
          if (!reducedMotion()) await wait(1800); // long enough to see it open
          return { ok: true, note: t.caseOpened(CASE_SHORT[id]?.[lang] ?? workName(id, lang)) };
        },
      },
      briefStep(t.buildBrief, t, (c) => ({ role: role!.id, skills: c.skills })),
    ],
  };
}

// ── Running ──────────────────────────────────────────────────────────────────────────────
type Running = { id: number; stopped: boolean; manual: boolean };
let current: Running | null = null;

const stepPatch = (id: number, i: number, p: Partial<TaskStep>) => {
  const m = conv().msgs.find((x) => x.id === id);
  if (!m || !("kind" in m) || m.kind !== "task") return;
  patchMsg(id, { steps: m.steps.map((st, j) => (j === i ? { ...st, ...p } : st)) });
};
const flicker = (d: "thinking" | "answering" | "calm") => dispatchEvent(new CustomEvent("sana-state", { detail: d }));

/** Stops the running task: the step under way goes back to waiting, and Sana says so. */
export function stopTask() {
  const r = current;
  if (!r) return;
  r.stopped = true;
  current = null;
  const m = conv().msgs.find((x) => x.id === r.id);
  if (m && "kind" in m && m.kind === "task") {
    patchMsg(r.id, {
      status: "stopped",
      endedAt: Date.now(),
      outro: COPY[m.lang].stopped,
      steps: m.steps.map((st) => (st.state === "run" ? { ...st, state: "wait" } : st)),
    });
  }
  flicker("calm");
}

export const taskRunning = () => current !== null;

/** Runs a plan as a task message. The page tools act at once; the conversation closes so the page can be seen. */
async function runPlan(goal: Goal, lang: Lang, role: Role | null, extra: { skills?: string[]; field?: Category } = {}) {
  stopTask();
  closeSana();
  setTourStep(null);
  const plan = planFor(goal, lang, role, extra.field);
  const id = push({
    from: "sana",
    kind: "task",
    goal,
    role: role?.id ?? null,
    lang,
    intro: plan.intro,
    steps: plan.steps.map((st) => ({ label: st.label, state: "wait" })),
    skills: extra.skills,
    status: "running",
  });
  const r: Running = { id, stopped: false, manual: false };
  current = r;

  // The visitor scrolling the page themselves (not the task bar): stop moving the page.
  const mine = (e: Event) => (e.target as HTMLElement | null)?.closest?.(".task-cap, .sana-chat");
  const onUser = (e: Event) => {
    if (mine(e)) return;
    if (e instanceof KeyboardEvent && !["PageDown", "PageUp", "ArrowDown", "ArrowUp", " ", "Home", "End"].includes(e.key)) return;
    if (e instanceof KeyboardEvent && (e.target as HTMLElement).closest?.("input, textarea")) return;
    r.manual = true;
  };
  const opts = { passive: true } as const;
  addEventListener("wheel", onUser, opts);
  addEventListener("touchmove", onUser, opts);
  addEventListener("keydown", onUser);

  const ctx = (): Ctx => ({ lang, role, skills: extra.skills, manual: r.manual });
  try {
    for (let i = 0; i < plan.steps.length; i++) {
      if (r.stopped) return;
      stepPatch(id, i, { state: "run" });
      flicker("thinking");
      await wait(beat());
      if (r.stopped) return;
      let out: Out;
      try {
        out = await plan.steps[i].run(ctx());
      } catch {
        out = { ok: false, note: COPY[lang].failed };
      }
      if (r.stopped) return;
      stepPatch(id, i, { state: out.ok ? "ok" : "fail", note: out.note });
      if (out.ok) flash("small");
    }
    closeCaseStudy();
    patchMsg(id, { status: "done", endedAt: Date.now(), outro: plan.outro?.(ctx()) });
    flicker("answering");
    flash("big");
  } finally {
    removeEventListener("wheel", onUser);
    removeEventListener("touchmove", onUser);
    removeEventListener("keydown", onUser);
    if (current === r) current = null;
  }
}

/** A goal from the visitor: the role question first when the role is needed and unknown, then the task. */
export function startGoal(hit: GoalHit) {
  noteGoal(hit.goal, hit.role);
  if (hit.goal === "interview_request") return startInterview(hit.role, hit.lang);
  const role = roleById(hit.role);
  if (!role && hit.goal !== "brief_for_manager") {
    answer(() => push({ from: "sana", kind: "role", goal: hit.goal, lang: hit.lang, skills: hit.skills }));
    return;
  }
  void runPlan(hit.goal, hit.lang, role, { skills: hit.skills });
}

/** The role question answered (a choice, or a role typed in reply). */
export function answerRole(msgId: number, roleId: RoleId) {
  const m = conv().msgs.find((x) => x.id === msgId);
  if (!m || !("kind" in m) || m.kind !== "role") return;
  const role = roleById(roleId)!;
  patchMsg(msgId, { done: true });
  push({ from: "you", text: role.name[m.lang] });
  startGoal({ goal: m.goal, role: roleId, lang: m.lang, skills: m.skills });
}

/** The open role question, if Sana's last message is one. */
export function pendingRole(): Extract<Msg, { kind: "role" }> | null {
  const last = [...conv().msgs].reverse().find((m) => m.from === "sana");
  return last && "kind" in last && last.kind === "role" && !last.done ? last : null;
}

/** Sana's own offer (after two works of one field): a brief focused on that field. */
export function exploreField(field: Category, role: Role, lang: Lang) {
  noteGoal("explore_interest", role.id);
  void runPlan("explore_interest", lang, role, { field });
}


// ── «اطلب مقابلة»: three short questions, one after another (each may be skipped), then a draft ──────────

export type InterviewField = "name" | "org" | "job";
export const INTERVIEW_FIELDS: InterviewField[] = ["name", "org", "job"];

const IV = {
  ar: {
    intro: "سأُعدّ لك رسالة طلب مقابلة. ثلاثة أسئلة قصيرة، ويمكنك تخطي أي منها:",
    q: { name: "ما اسمك؟", org: "ما الجهة التي تمثّلها؟", job: "ما الوظيفة أو الفرصة؟" },
    next: "التالي",
    skip: "تخطَّ",
    skipped: "تخطّيته",
    ready: "جهّزتُ الرسالة؛ اضغط إرسال من بريدك.",
    subject: "الموضوع",
    body: "نص الرسالة",
    to: "إلى",
    openMail: "افتح في بريدي",
    copy: "انسخ الرسالة",
    copied: "نُسخت الرسالة",
    copyFailed: "تعذّر النسخ؛ انسخ النص من الحقل أعلاه.",
  },
  en: {
    intro: "I'll prepare an interview request for you. Three short questions; skip any of them:",
    q: { name: "What's your name?", org: "Which organization are you with?", job: "What's the role or opportunity?" },
    next: "Next",
    skip: "Skip",
    skipped: "skipped",
    ready: "I've prepared the message; press send in your email.",
    subject: "Subject",
    body: "Message",
    to: "To",
    openMail: "Open in my email",
    copy: "Copy the message",
    copied: "Message copied",
    copyFailed: "Couldn't copy; copy the text from the box above.",
  },
};
export const interviewCopy = (lang: Lang) => IV[lang];

/** Starts the interview request; the job is filled in already when the role is known. From the brief, the
 * conversation opens to hold it. */
export function startInterview(roleId: RoleId | null, lang: Lang, inChat = false) {
  stopTask();
  if (inChat) openSana();
  const role = roleById(roleId);
  answer(() => push({ from: "sana", kind: "interview", lang, role: role?.id ?? null, step: 0, answers: role ? { job: role.name[lang] } : {} }));
}

/** One answer (null = skipped). After the third, Sana writes the draft; she never sends it herself. */
export function answerInterview(msgId: number, value: string | null) {
  const m = conv().msgs.find((x) => x.id === msgId);
  if (!m || !("kind" in m) || m.kind !== "interview" || m.draft) return;
  const field = INTERVIEW_FIELDS[m.step];
  const answers = { ...m.answers, [field]: value?.trim() || undefined };
  const step = m.step + 1;
  if (step < INTERVIEW_FIELDS.length) return patchMsg(msgId, { answers, step });
  const role = m.role ?? detectRole(answers.job ?? "")?.id ?? null;
  const draft = draftEmail({ lang: m.lang, ...answers, role, link: `${location.origin}/#brief-${briefSlug(role)}` });
  patchMsg(msgId, { answers, step, role, draft });
  flicker("answering");
  flash("beat");
}

// ── «كلّفني بمهمة»: the goals as text choices ─────────────────────────────────────────────

/** Opens the choices (the conversation's language is the site's). */
export const offerGoals = (lang: Lang) => answer(() => push({ from: "sana", kind: "goals", lang }));

/** A choice taken: a role the visitor named earlier is used; otherwise Sana asks for one. */
export function chooseGoal(msgId: number, goal: Goal, label: string) {
  const m = conv().msgs.find((x) => x.id === msgId);
  if (!m || !("kind" in m) || m.kind !== "goals") return;
  patchMsg(msgId, { done: true });
  push({ from: "you", text: label });
  startGoal({ goal, role: visitor().role, lang: m.lang });
}
