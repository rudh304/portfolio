// Sana's chat panel: one panel for every entry point (top bar, hero box, Ctrl/⌘ K or "/", floating button; see
// src/lib/sana.ts). A 400 px side panel on wide screens, a bottom sheet at 85% on phones. Message bubbles, a
// «سَنا تكتب…» line while her spark thinks, works as small cards with «افتح», two follow-up questions after each
// answer, the tour and recruiter mode, voice (when the browser has it), «محادثة جديدة». The conversation is kept
// for the session. Esc closes it and focus goes back to what opened it; answers are announced (aria-live).
// Known commands ("filter: Power BI") still run instantly; direct requests (filter, open, copy…) run at once.

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ask, matchJob, SUGGESTIONS, type AgentReply, type JobMatch } from "../agent/engine";
import type { Action } from "../agent/knowledge";
import { QUICK_COMMANDS, type Command } from "../data/commands";
import { CV_HREF } from "../data/profile";
import { coverMedia, workById } from "../data/projects";
import { copyText, download, useAgentActions } from "../lib/agentActions";
import { looksLikeCommand, parseCommand } from "../lib/commands";
import { useLang } from "../lib/i18n";
import { filterLabel, usePage } from "../lib/page";
import { closeSana, openSana, startTour, takePending, useSana } from "../lib/sana";
import { readStore, writeStore } from "../lib/storage";
import { canListen, listen, speak, stopSpeaking, useVoices, voiceFor } from "../lib/voice";
import { NAV_IDS } from "./TopBar";
import { Spark, type SparkState } from "./Spark";
import { SanadakCover } from "./WorkGallery";
import { WorkImage } from "./WorkImage";

type MsgBody =
  | { from: "you"; text: string }
  | { from: "sana"; kind: "reply"; reply: AgentReply; status?: string }
  | { from: "sana"; kind: "command"; label: string; ok: boolean }
  | { from: "sana"; kind: "form"; done?: boolean }
  | { from: "sana"; kind: "match"; result: JobMatch };
type Msg = { id: number } & MsgBody;

const CHAT_KEY = "sana-chat";
const MIC_KEY = "sana-mic-note";
const isMac = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform);
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** On narrow screens the panel covers the page: it closes when an action takes the visitor somewhere. */
const narrow = () => matchMedia("(max-width: 899px)").matches;

function loadChat(): Msg[] {
  try {
    const m = JSON.parse(readStore("session", CHAT_KEY) ?? "[]");
    return Array.isArray(m) ? m : [];
  } catch {
    return [];
  }
}

export function SanaPanel() {
  const { s, lang, dir, toggleLang } = useLang();
  const { open, pending } = useSana();
  const { setFilter, openWork, scrollTo } = usePage();
  const { run, label } = useAgentActions();
  const [msgs, setMsgs] = useState<Msg[]>(loadChat);
  const [input, setInput] = useState("");
  const [spark, setSpark] = useState<SparkState>("calm");
  const [thinking, setThinking] = useState(false);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(Math.max(0, ...msgs.map((m) => m.id)) + 1);
  const stopMic = useRef<() => void>(() => {});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useVoices();

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => writeStore("session", CHAT_KEY, JSON.stringify(msgs.slice(-40))), [msgs]);

  const push = (m: MsgBody) => {
    const id = nextId.current++;
    setMsgs((x) => [...x, { ...m, id } as Msg]);
    return id;
  };
  const patch = (id: number, p: { status?: string; done?: boolean }) => setMsgs((x) => x.map((m) => (m.id === id ? ({ ...m, ...p } as Msg) : m)));

  // Keyboard: Ctrl/⌘ K toggles, "/" opens, Esc closes (a dialog above the panel closes first).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closeSana();
        else openSana();
      } else if (e.key === "/" && !typing && !open && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        openSana();
      } else if (e.key === "Escape" && open && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        closeSana();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  // Opening: focus the field, then ask what was typed elsewhere (or open recruiter mode).
  useEffect(() => {
    if (!open) {
      stopMic.current();
      return;
    }
    // The chat lives in sessionStorage only: if the session was cleared while the page stayed open, start afresh
    // instead of writing the old conversation back from memory.
    if (readStore("session", CHAT_KEY) === null) setMsgs([]);
    requestAnimationFrame(() => inputRef.current?.focus());
    const p = takePending();
    if (p?.match) startMatch();
    else if (p?.q) submit(p.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  useEffect(() => {
    // Down to the newest message (a long answer shows from its start).
    const log = logRef.current;
    const el = log?.lastElementChild as HTMLElement | null;
    if (!log || !el) return;
    requestAnimationFrame(() =>
      el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: el.offsetHeight > log.clientHeight ? "start" : "end" }),
    );
  }, [msgs, thinking, open]);

  /** Sana thinks for 300–600 ms (spark flickers, «سَنا تكتب…»), then answers with a flash. */
  const answer = (fn: () => number) => {
    const go = () => {
      setThinking(false);
      const id = fn();
      if (reducedMotion()) return setSpark("calm");
      setFlashId(id);
      setSpark("answering");
      later(() => setSpark("calm"), 800);
    };
    if (reducedMotion()) return go();
    setThinking(true);
    setSpark("thinking");
    later(go, 300 + Math.random() * 300);
  };

  const goes = (a: Action) => a.type !== "download" && a.type !== "copy" && a.type !== "link" && a.type !== "match";

  const doAction = (a: Action, msgId: number) => {
    if (a.type === "copy") {
      void copyText(a.value).then((ok) => patch(msgId, { status: ok ? `✓ ${s.sana.copied}` : `${s.sana.copyFailed} ${a.value}` }));
      return;
    }
    if (a.type === "match") return startMatch();
    if (a.type === "tour") return startTour();
    run(a);
    if (goes(a) && narrow()) closeSana();
  };

  const runCommand = (c: Command) => {
    if (c.type === "filter") {
      setFilter(c.value);
      scrollTo("work");
    } else if (c.type === "scroll") scrollTo(c.target);
    else if (c.type === "open") openWork(c.id);
    else if (c.type === "download") download(CV_HREF);
    else toggleLang();
    if (c.type !== "download" && c.type !== "lang" && narrow()) closeSana();
  };

  const commandLabel = (c: Command): string => {
    if (c.type === "filter") return c.value ? `${s.query.actionFilter}: ${filterLabel(c.value, s.data.fields, lang)}` : s.commands.all;
    if (c.type === "scroll") {
      const name = c.target === "hero" ? s.nav.home : s.nav.links[c.target as (typeof NAV_IDS)[number]];
      return `${s.query.actionScroll}: ${name ?? c.target}`;
    }
    if (c.type === "open") return `${s.query.actionOpen}: ${s.works[c.id as keyof typeof s.works]?.title ?? c.id}`;
    if (c.type === "download") return s.commands.cv;
    return s.commands.lang;
  };

  function submit(text: string) {
    const q = text.trim().slice(0, 300);
    if (!q) return;
    setInput("");
    push({ from: "you", text: q });
    const cmd = parseCommand(q);
    if (cmd) {
      push({ from: "sana", kind: "command", label: commandLabel(cmd), ok: true });
      return runCommand(cmd);
    }
    if (looksLikeCommand(q)) {
      push({ from: "sana", kind: "command", label: s.query.commandFailed, ok: false });
      return;
    }
    const reply = ask(q);
    answer(() => {
      const id = push({ from: "sana", kind: "reply", reply });
      if (reply.auto) reply.actions.forEach((a) => doAction(a, id));
      return id;
    });
  }

  function startMatch() {
    setMsgs((x) => x.map((m) => ("kind" in m && m.kind === "form" ? { ...m, done: true } : m)));
    answer(() => push({ from: "sana", kind: "form" }));
  }

  const runMatch = (formId: number, text: string) => {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    if (!words) return;
    patch(formId, { done: true });
    push({ from: "you", text: `${s.sana.matchYou} (${words} ${s.sana.words})` });
    const result = matchJob(text, lang);
    answer(() => push({ from: "sana", kind: "match", result }));
  };

  const newChat = () => {
    stopSpeaking();
    setSpeaking(null);
    setMsgs([]);
    inputRef.current?.focus();
  };

  const toggleMic = () => {
    if (listening) return stopMic.current();
    if (readStore("session", MIC_KEY) !== "1") {
      writeStore("session", MIC_KEY, "1");
      setMicNote(true);
    }
    setListening(true);
    stopMic.current = listen(lang, setInput, () => {
      setListening(false);
      inputRef.current?.focus();
    });
  };

  const readAloud = (id: number, text: string, l: "ar" | "en") => {
    if (speaking === id) {
      stopSpeaking();
      return setSpeaking(null);
    }
    if (speak(text, l, () => setSpeaking((x) => (x === id ? null : x)))) setSpeaking(id);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    stopMic.current();
    submit(input);
  };

  if (!open) return null;

  const arrow = dir === "rtl" ? "←" : "→";
  const last = [...msgs].reverse().find((m) => m.from === "sana" && "kind" in m && (m.kind === "reply" || m.kind === "match"));

  return (
    <>
      <div className="sp-backdrop" onClick={closeSana} aria-hidden="true" />
      <section id="sana-panel" className="sana-panel" role="dialog" aria-modal="false" aria-labelledby="sp-title">
        <header className="sp-head">
          <div className="sp-top">
            <Spark state={spark} size={24} />
            <h2 id="sp-title">{s.sana.name}</h2>
            <div className="sp-head-btns">
            {msgs.length > 0 && (
              <button type="button" className="sp-new" onClick={newChat}>
                {s.sana.newChat}
              </button>
            )}
            <button type="button" className="x" onClick={closeSana} aria-label={s.query.close}>
                ✕
              </button>
            </div>
          </div>
          <p className="sp-line">{s.sana.line}</p>
          <p className="inspired">{s.sana.inspired}</p>
        </header>

        <div ref={logRef} className="sp-log" aria-live="polite" aria-relevant="additions">
          {msgs.length === 0 && (
            <div className="sp-start">
              <p>{s.query.suggestions}</p>
              <div className="chips">
                {SUGGESTIONS[lang].map((q) => (
                  <button key={q} type="button" onClick={() => submit(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <p>{s.query.quickCommands}</p>
              <div className="chips">
                {QUICK_COMMANDS[lang].map((q) => (
                  <button key={q} type="button" onClick={() => submit(q)} dir={/^[a-z]/i.test(q) ? "ltr" : undefined}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m) => {
            if (m.from === "you")
              return (
                <p key={m.id} className="bub you" dir="auto">
                  <span className="sr-only">{s.query.you}: </span>
                  <bdi>{m.text}</bdi>
                </p>
              );
            if (m.kind === "command")
              return (
                <p key={m.id} className={m.ok ? "cmd ok" : "cmd"}>
                  {m.ok ? `✓ ${m.label}` : m.label}
                </p>
              );
            if (m.kind === "form")
              return <MatchForm key={m.id} done={!!m.done} onMatch={(t) => runMatch(m.id, t)} />;
            const r = m.kind === "reply" ? m.reply : m.result;
            const actions = m.kind === "match" ? m.result.actions : m.reply.auto ? [] : m.reply.actions;
            const follow = m.kind === "reply" ? m.reply.followUps : [];
            const hasVoice = !!voiceFor(r.lang);
            return (
              <div key={m.id} className={m.id === flashId ? "bub sana flash" : "bub sana"} dir={r.lang === "ar" ? "rtl" : "ltr"} lang={r.lang}>
                <p className="who">
                  <Spark size={13} /> {s.sana.name}
                </p>
                <p className="txt">
                  <Linkified text={r.text} />
                </p>
                {m.kind === "reply" && m.status && (
                  <p className="status" role="status">
                    {m.status}
                  </p>
                )}
                {r.projectIds.length > 0 && <MiniCards ids={r.projectIds} onOpen={(id) => doAction({ type: "open", projectId: id }, m.id)} />}
                {(actions.length > 0 || hasVoice) && (
                  <div className="acts">
                    {actions.map((a, i) => (
                      <button key={i} type="button" onClick={() => doAction(a, m.id)}>
                        {label(a)}
                      </button>
                    ))}
                    {hasVoice && (
                      <button type="button" className="read" onClick={() => readAloud(m.id, r.text, r.lang)} aria-pressed={speaking === m.id}>
                        {speaking === m.id ? s.sana.stopReading : s.sana.readAloud}
                      </button>
                    )}
                  </div>
                )}
                {follow.length > 0 && m === last && (
                  <div className="next" role="group" aria-label={s.sana.next}>
                    {follow.map((q) => (
                      <button key={q} type="button" onClick={() => submit(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {thinking && (
            <p className="typing">
              <Spark state="thinking" size={14} /> {s.sana.typing}
            </p>
          )}
        </div>

        <div className="sp-tools">
          <button type="button" onClick={() => submit(s.sana.tourBtn)}>
            {s.sana.tourBtn}
          </button>
          <button type="button" onClick={startMatch}>
            {s.sana.matchBtn}
          </button>
        </div>

        {micNote && (
          <p className="mic-note" role="note">
            {s.sana.micNote}
          </p>
        )}
        <form className="sp-form" onSubmit={onSubmit} role="search">
          <label htmlFor="sp-q" className="sr-only">
            {s.query.label}
          </label>
          <input
            id="sp-q"
            ref={inputRef}
            autoComplete="off"
            maxLength={300}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={s.query.placeholder}
          />
          {canListen() && (
            <button type="button" className={listening ? "mic on" : "mic"} onClick={toggleMic} aria-pressed={listening} aria-label={listening ? s.sana.micStop : s.sana.mic}>
              <MicIcon />
            </button>
          )}
          <button type="submit" className="send" aria-label={s.sana.send}>
            {arrow}
          </button>
        </form>
        <p className="sp-note">
          {s.query.note} <kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </p>
      </section>
    </>
  );
}

/** Recruiter mode: paste a description; matched in the browser, sent nowhere. */
function MatchForm({ done, onMatch }: { done: boolean; onMatch: (text: string) => void }) {
  const { s } = useLang();
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!done) requestAnimationFrame(() => ref.current?.focus());
  }, [done]);
  if (done) return null;
  return (
    <form
      className="bub sana match-form"
      onSubmit={(e) => {
        e.preventDefault();
        onMatch(text);
      }}
    >
      <label htmlFor="sp-jd">{s.sana.matchLabel}</label>
      <textarea id="sp-jd" ref={ref} rows={6} maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} placeholder={s.sana.matchPlaceholder} dir="auto" />
      <button type="submit" disabled={!text.trim()}>
        {s.sana.matchGo}
      </button>
    </form>
  );
}

/** Works named in an answer: small cards with the cover, the name and «افتح» (opens the viewer). */
function MiniCards({ ids, onOpen }: { ids: string[]; onOpen: (id: string) => void }) {
  const { s } = useLang();
  return (
    <ul className="mini-cards">
      {ids.map((id) => {
        const w = workById(id);
        const tx = s.works[id as keyof typeof s.works];
        if (!w || !tx) return null;
        const cover = coverMedia(w);
        return (
          <li key={id} style={{ ["--hue" as string]: w.hue }}>
            <div className="mc-im">
              {cover ? <WorkImage media={cover} alt="" sizes="96px" /> : <SanadakCover work={w} />}
            </div>
            <b>{tx.title}</b>
            <button type="button" onClick={() => onOpen(id)} aria-label={`${s.sana.open}: ${tx.title}`}>
              {s.sana.open}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const MicIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
    <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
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
