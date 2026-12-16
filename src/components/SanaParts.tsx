// Pieces shared by Sana's place in the hero (SanaHero.tsx) and her floating conversation (SanaChat.tsx): the writing
// line (underline only, the mic while it is in use, suggestions, Sana's small petal to send), the suggestions menu,
// an answer written as text (works as
// links with their picture on hover, actions as gold links, follow-ups), recruiter mode's text area, a task with
// its plan, the role question, the goals of «كلّفني بمهمة» and the interview request.

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ROLE_QUESTION, SUGGESTIONS, type Goal } from "../agent/engine";
import { ROLES } from "../agent/roles";
import { copyText, mailtoLink } from "../agent/tools";
import type { Action } from "../agent/knowledge";
import { QUICK_COMMANDS } from "../data/commands";
import { coverMedia, workById } from "../data/projects";
import type { Msg } from "../lib/conversation";
import { DICTS, useLang } from "../lib/i18n";
import { openBrief, startTour } from "../lib/sana";
import { useVisitor } from "../lib/visitor";
import { readStore, writeStore } from "../lib/storage";
import { answerInterview, answerRole, chooseGoal, INTERVIEW_FIELDS, interviewCopy, stopTask, taskCopy } from "../lib/tasks";
import { flashEl } from "../lib/flash";
import { canListen, listen } from "../lib/voice";
import { Petal } from "./Petal";
import { WorkImage } from "./WorkImage";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const MIC_KEY = "sana-mic-note";

/** Text links separated by «·». */
export function Dots({ items }: { items: { key: string; label: string; onClick: () => void; cls?: string }[] }) {
  return (
    <p className="sc-links">
      {items.map((x, i) => (
        <Fragment key={x.key}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <button type="button" className={x.cls ? `tl ${x.cls}` : "tl"} onClick={x.onClick}>
            {x.label}
          </button>
        </Fragment>
      ))}
    </p>
  );
}

/** The writing line: an underline only, the mic (where the browser has it), the suggestions, the send arrow. */
export function AskLine({
  id,
  big = false,
  prompts,
  onSubmit,
  inputRef,
}: {
  id: string;
  big?: boolean;
  prompts: string[]; // the placeholder; with several, it changes every 4 s
  onSubmit: (text: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const { s, lang } = useLang();
  const [text, setText] = useState("");
  const [n, setN] = useState(0);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [menu, setMenu] = useState(false);
  const stopMic = useRef<() => void>(() => {});
  const ownRef = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? ownRef;
  const wrap = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const sendBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (prompts.length < 2) return;
    const t = setInterval(() => setN((x) => (x + 1) % prompts.length), 4000);
    return () => clearInterval(t);
  }, [prompts.length]);
  useEffect(() => () => stopMic.current(), []);

  // The menu closes on Esc (focus back to its button) or a click outside it.
  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [menu]);

  const send = (q: string) => {
    if (q.trim()) flashEl(sendBtn.current?.querySelector("svg"), "beat");
    stopMic.current();
    setMenu(false);
    setText("");
    onSubmit(q);
  };
  const onForm = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };
  const toggleMic = () => {
    if (listening) return stopMic.current();
    if (readStore("session", MIC_KEY) !== "1") {
      writeStore("session", MIC_KEY, "1");
      setMicNote(true);
    }
    setListening(true);
    stopMic.current = listen(lang, setText, () => {
      setListening(false);
      ref.current?.focus();
    });
  };

  return (
    <div ref={wrap} className={big ? "ask-line big" : "ask-line"}>
      {micNote && <p className="sc-note">{s.sana.micNote}</p>}
      <form className="sc-form" onSubmit={onForm} role="search">
        <label htmlFor={id} className="sr-only">
          {s.query.label}
        </label>
        <input id={id} ref={ref} autoComplete="off" maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} placeholder={prompts[n]} />
        {canListen() && (
          <button
            type="button"
            className={listening ? "sc-mic on" : "sc-mic"}
            onMouseDown={(e) => e.preventDefault() /* the line keeps focus, so the mic stays shown */}
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? s.sana.micStop : s.sana.mic}
          >
            <MicIcon />
          </button>
        )}
        <button
          ref={menuBtn}
          type="button"
          className={menu ? "sc-sugg on" : "sc-sugg"}
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls={`${id}-menu`}
          aria-label={s.sana.suggest}
        >
          <SuggestIcon />
        </button>
        <button ref={sendBtn} type="submit" className="sc-send" aria-label={s.sana.send}>
          <Petal size={18} />
        </button>
      </form>
      {menu && (
        <SuggestMenu
          id={`${id}-menu`}
          onPick={send}
          onClose={() => {
            setMenu(false);
            menuBtn.current?.focus();
          }}
        />
      )}
    </div>
  );
}

/** Questions and shortcuts as plain text, no heavy box. Esc or a click outside closes it. */
function SuggestMenu({ id, onPick, onClose }: { id: string; onPick: (q: string) => void; onClose: () => void }) {
  const { s, lang } = useLang();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  const questions = SUGGESTIONS[lang].filter((q) => !QUICK_COMMANDS[lang].includes(q)).slice(0, 5);
  // Tasks: the three goals and the interview request; the general tour too once the tour button is the role's.
  const g = s.sana.goals;
  const { role } = useVisitor();
  const tasks = [g.recruit, g.brief, g.fit, g.interview, ...(role ? [g.generalTour] : [])];
  const group = (title: string, items: string[], isFirst: boolean): ReactNode => (
    <div className="sm-group">
      <p className="sm-title">{title}</p>
      <ul>
        {items.map((q, i) => (
          <li key={q}>
            <button ref={isFirst && i === 0 ? first : undefined} type="button" className="tl" onClick={() => onPick(q)}>
              {q}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div
      id={id}
      className="sugg-menu"
      role="group"
      aria-label={s.sana.suggest}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      {group(s.sana.questions, questions, true)}
      {group(s.sana.shortcuts, QUICK_COMMANDS[lang], false)}
      {group(s.sana.tasks, tasks, false)}
    </div>
  );
}

/** Types itself in (3 characters / 18 ms) when new; screen readers get the whole text at once. */
export function Typed({ text, animate }: { text: string; animate: boolean }) {
  const [n, setN] = useState(animate && !reducedMotion() ? 0 : text.length);
  useEffect(() => {
    if (n >= text.length) return;
    const id = setTimeout(() => setN((x) => Math.min(text.length, x + 3)), 18);
    return () => clearTimeout(id);
  }, [n, text.length]);
  return (
    <>
      <span aria-hidden="true">
        <Linkified text={text.slice(0, n)} />
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

/** One of Sana's messages, written as text: the answer, works, gold actions, up to two follow-ups. */
export function Answer({
  m,
  fresh,
  last,
  old = "",
  label,
  onAction,
  onAsk,
  onMatch,
  onPeek,
}: {
  m: Msg;
  fresh: boolean;
  last: boolean;
  old?: string;
  label: (a: Action) => string;
  onAction: (a: Action, id: number) => void;
  onAsk: (q: string) => void;
  onMatch: (id: number, text: string) => void;
  onPeek: (p: Peek) => void;
}) {
  if (m.from === "you") return null;
  if (m.kind === "command") return <p className={(m.ok ? "cmd ok" : "cmd") + old}>{m.ok ? `✓ ${m.label}` : m.label}</p>;
  if (m.kind === "form") return <MatchForm done={!!m.done} onMatch={(t) => onMatch(m.id, t)} />;
  if (m.kind === "task") return <TaskView m={m} old={old} />;
  if (m.kind === "role") return <RoleAsk m={m} old={old} />;
  if (m.kind === "interview") return <InterviewView m={m} old={old} />;
  if (m.kind === "goals") return <GoalsAsk m={m} old={old} />;
  const r = m.kind === "reply" ? m.reply : m.result;
  const actions = m.kind === "match" ? m.result.actions : m.reply.auto ? [] : m.reply.actions;
  const follow = m.kind === "reply" && last ? m.reply.followUps.slice(0, 2) : [];
  return (
    <div className={"sc-ans" + old + (fresh ? " flash" : "")} dir={r.lang === "ar" ? "rtl" : "ltr"} lang={r.lang}>
      <p className="txt">
        <Typed text={r.text} animate={fresh} />
      </p>
      {m.kind === "reply" && m.status && (
        <p className="status" role="status">
          {m.status}
        </p>
      )}
      {r.projectIds.length > 0 && <WorkLinks ids={r.projectIds} onOpen={(id) => onAction({ type: "open", projectId: id }, m.id)} onPeek={onPeek} />}
      {actions.length > 0 && <Dots items={actions.map((a, i) => ({ key: `a${i}`, label: label(a), cls: "gold", onClick: () => onAction(a, m.id) }))} />}
      {follow.length > 0 && <Dots items={follow.map((q) => ({ key: q, label: q, onClick: () => onAsk(q) }))} />}
    </div>
  );
}

/** A task: what Sana understood, the numbered plan with each step's state and result, «أوقفي المهمة» while it runs. */
export function TaskView({ m, old = "" }: { m: Extract<Msg, { kind: "task" }>; old?: string }) {
  const t = taskCopy(m.lang);
  const b = DICTS[m.lang].brief;
  const arrow = m.lang === "ar" ? "←" : "→";
  return (
    <div className={"sc-ans task" + old} dir={m.lang === "ar" ? "rtl" : "ltr"} lang={m.lang}>
      <p className="txt">{m.intro}</p>
      <ol className="task-steps">
        {m.steps.map((st, i) => (
          <li key={i} className={st.state}>
            <span className="ts-mark" aria-hidden="true">
              {st.state === "run" ? <Petal state="thinking" size={20} /> : st.state === "ok" ? "✓" : st.state === "fail" ? "✕" : "◌"}
            </span>
            <span>
              {st.label}
              {st.note && <span className="ts-note"> {arrow} {st.note}</span>}
            </span>
          </li>
        ))}
      </ol>
      {m.status === "running" && (
        <p className="sc-links">
          <button type="button" className="tl gold" onClick={stopTask}>
            {t.stop}
          </button>
        </p>
      )}
      {m.outro && <p className="txt">{m.outro}</p>}
      {m.status === "done" && m.goal !== "fit_check" && (
        <p className="sc-links">
          <button type="button" className="tl gold" onClick={() => openBrief({ role: m.role, skills: m.skills })}>
            {b.open}
          </button>
        </p>
      )}
      {m.status === "done" && m.goal === "fit_check" && (
        <p className="sc-links">
          {b.offer}{" "}
          <button type="button" className="tl gold" onClick={() => openBrief({ role: m.role })}>
            {b.offerYes}
          </button>
        </p>
      )}
    </div>
  );
}

/** «لأي وظيفة أو مجال؟» with the roles as text choices (a role can also be typed in reply). */
function RoleAsk({ m, old = "" }: { m: Extract<Msg, { kind: "role" }>; old?: string }) {
  return (
    <div className={"sc-ans" + old} dir={m.lang === "ar" ? "rtl" : "ltr"} lang={m.lang}>
      <p className="txt">{ROLE_QUESTION[m.lang]}</p>
      {!m.done && <Dots items={ROLES.map((r) => ({ key: r.id, label: r.name[m.lang], onClick: () => answerRole(m.id, r.id) }))} />}
    </div>
  );
}

/** «كلّفني بمهمة»: the three goals as text choices; a pasted job description works from the writing line. */
function GoalsAsk({ m, old = "" }: { m: Extract<Msg, { kind: "goals" }>; old?: string }) {
  const g = DICTS[m.lang].sana.goals;
  const choices: [Goal, string][] = [
    ["recruit_for_role", g.recruit],
    ["brief_for_manager", g.brief],
    ["fit_check", g.fit],
  ];
  return (
    <div className={"sc-ans" + old} dir={m.lang === "ar" ? "rtl" : "ltr"} lang={m.lang}>
      <p className="txt">{g.intro}</p>
      {!m.done && (
        <>
          <Dots items={choices.map(([goal, label]) => ({ key: goal, label, cls: "gold", onClick: () => chooseGoal(m.id, goal, label) }))} />
          <p className="sc-note">{g.paste}</p>
        </>
      )}
    </div>
  );
}

/** «اطلب مقابلة»: the three questions one after another (each may be skipped), then the draft to edit, open in
 * the visitor's email or copy. The email address is shown as text too, since mailto does not work everywhere. */
function InterviewView({ m, old = "" }: { m: Extract<Msg, { kind: "interview" }>; old?: string }) {
  const t = interviewCopy(m.lang);
  const field = INTERVIEW_FIELDS[m.step];
  const [val, setVal] = useState(m.answers[field] ?? "");
  const [subject, setSubject] = useState(m.draft?.subject ?? "");
  const [body, setBody] = useState(m.draft?.body ?? "");
  const [status, setStatus] = useState("");
  useEffect(() => setVal(m.answers[INTERVIEW_FIELDS[m.step]] ?? ""), [m.step, m.answers]);
  useEffect(() => {
    if (!m.draft) return;
    setSubject(m.draft.subject);
    setBody(m.draft.body);
  }, [m.draft]);
  const id = `iv-${m.id}`;
  const draft = m.draft ? { to: m.draft.to, subject, body } : null;
  return (
    <div className={"sc-ans interview" + old} dir={m.lang === "ar" ? "rtl" : "ltr"} lang={m.lang}>
      <p className="txt">{t.intro}</p>
      {INTERVIEW_FIELDS.slice(0, m.step).map((f) => (
        <p key={f} className="iv-done">
          {t.q[f]} <span>— {m.answers[f] ?? t.skipped}</span>
        </p>
      ))}
      {!draft && field && (
        <form
          className="sc-match iv-form"
          onSubmit={(e) => {
            e.preventDefault();
            answerInterview(m.id, val);
          }}
        >
          <label htmlFor={id}>{t.q[field]}</label>
          <input id={id} value={val} maxLength={120} onChange={(e) => setVal(e.target.value)} autoComplete="off" autoFocus dir="auto" />
          <p className="sc-links">
            <button type="submit" className="tl gold">
              {t.next}
            </button>
            <span aria-hidden="true"> · </span>
            <button type="button" className="tl" onClick={() => answerInterview(m.id, null)}>
              {t.skip}
            </button>
          </p>
        </form>
      )}
      {draft && (
        <div className="sc-match iv-draft">
          <p className="txt">{t.ready}</p>
          <label htmlFor={`${id}-s`}>{t.subject}</label>
          <input id={`${id}-s`} value={subject} onChange={(e) => setSubject(e.target.value)} dir="auto" />
          <label htmlFor={`${id}-b`}>{t.body}</label>
          <textarea id={`${id}-b`} value={body} rows={9} onChange={(e) => setBody(e.target.value)} dir="auto" />
          <p className="iv-to">
            {t.to}: <span dir="ltr">{draft.to}</span>
          </p>
          <p className="sc-links">
            <a className="tl gold" href={mailtoLink(draft)}>
              {t.openMail}
            </a>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              className="tl"
              onClick={() => void copyText(`${t.subject}: ${subject}\n\n${body}`).then((ok) => setStatus(ok ? `✓ ${t.copied}` : t.copyFailed))}
            >
              {t.copy}
            </button>
          </p>
          {status && (
            <p className="status" role="status">
              {status}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Recruiter mode: a writing area with an underline only, growing with the text; matched locally, sent nowhere. */
export function MatchForm({ done, onMatch }: { done: boolean; onMatch: (text: string) => void }) {
  const { s, dir } = useLang();
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!done) requestAnimationFrame(() => ref.current?.focus());
  }, [done]);
  useLayoutEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${Math.min(t.scrollHeight, 260)}px`;
  }, [text]);
  if (done) return null;
  return (
    <form
      className="sc-match"
      onSubmit={(e) => {
        e.preventDefault();
        onMatch(text);
      }}
    >
      <label htmlFor="sc-jd">{s.sana.matchLabel}</label>
      <textarea id="sc-jd" ref={ref} rows={2} maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} placeholder={s.sana.matchPlaceholder} dir="auto" />
      <button type="submit" className="tl gold" disabled={!text.trim()}>
        {s.sana.matchGo} {dir === "rtl" ? "←" : "→"}
      </button>
    </form>
  );
}

/** Works named in an answer, as text links «name ←»; the picture shows on hover or focus. */
export type Peek = { id: string; x: number; y: number } | null;

function WorkLinks({ ids, onOpen, onPeek }: { ids: string[]; onOpen: (id: string) => void; onPeek: (p: Peek) => void }) {
  const { s, dir } = useLang();
  const arrow = dir === "rtl" ? "←" : "→";
  const peek = (id: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    onPeek({ id, x: dir === "rtl" ? r.right : r.left, y: r.top });
  };
  return (
    <ul className="sc-works">
      {ids.map((id) => {
        const w = workById(id);
        const tx = s.works[id as keyof typeof s.works];
        if (!w || !tx) return null;
        return (
          <li key={id}>
            <button
              type="button"
              className="tl wl"
              style={{ ["--hue" as string]: w.hue }}
              onClick={() => onOpen(id)}
              onMouseEnter={(e) => peek(id, e.currentTarget)}
              onFocus={(e) => peek(id, e.currentTarget)}
              onMouseLeave={() => onPeek(null)}
              onBlur={() => onPeek(null)}
            >
              {tx.title} {arrow}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** The picture of the work under the cursor, above its link (outside any scrolling area, so it is never cut). */
export function PeekPic({ peek }: { peek: Peek }) {
  const { dir } = useLang();
  const w = peek && workById(peek.id);
  const cover = w ? coverMedia(w) : null;
  if (!peek || !cover) return null;
  const left = dir === "rtl" ? peek.x - 200 : peek.x;
  return (
    <span className="wl-pic" style={{ left: Math.max(12, Math.min(innerWidth - 212, left)), top: Math.max(12, peek.y - 133) }} aria-hidden="true">
      <WorkImage media={cover} alt="" sizes="200px" eager />
    </span>
  );
}

const MicIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
    <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Suggestions: three short lines with a small gold heart. */
const SuggestIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
    <path d="M4 7h10M4 12h13M4 17h8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="19.5" cy="5.5" r="2.2" fill="var(--gold)" />
  </svg>
);

const LINK = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+[a-z])/gi;

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(LINK).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} {...(part.startsWith("http") ? { href: part, target: "_blank", rel: "noopener noreferrer" } : { href: `mailto:${part}` })} dir="ltr">
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** «خذني في جولة» in gold; once the visitor has named a role, «جولة مخصصة لوظيفتك» (that role's works only). */
export function TourButton() {
  const { s } = useLang();
  const { role } = useVisitor();
  return (
    <button type="button" className="sh-tour" onClick={() => startTour(role)}>
      <Petal size={20} /> {role ? s.sana.tourMine : s.sana.tourBtn}
    </button>
  );
}
