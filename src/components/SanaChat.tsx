// Sana's conversation, written on the page beside her spark: no box, no frame, no border. A soft round ink gradient
// behind it (no edges) keeps it readable. Her line and the inspiration line, then a writing line (a thin underline,
// «اسألني… ▍», the mic icon, the send arrow as text) and suggestions as text links separated by «·». Answers type
// themselves in after her flash; works are text links (their picture shows on hover), follow-ups are text links,
// actions are gold text links. The last two answers stay in view, older ones fade upward; the whole conversation
// is kept for the session (sessionStorage) and scrolls inside the area. Esc, a click outside the text, or «✕»
// closes it, and the spark goes back to following. Phones: full width above the spark, over a gradient from below.
// Opened from the spark, the top bar, Ctrl/⌘ K (spark to the middle) or "/" (src/lib/sana.ts).

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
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
import { Spark } from "./Spark";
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
const WIDTH = 420;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => matchMedia("(max-width: 760px)").matches;

function loadChat(): Msg[] {
  try {
    const m = JSON.parse(readStore("session", CHAT_KEY) ?? "[]");
    return Array.isArray(m) ? m : [];
  } catch {
    return [];
  }
}

/** Text links separated by «·». */
function Dots({ items }: { items: { key: string; label: string; onClick: () => void; cls?: string; dir?: "ltr" }[] }) {
  return (
    <p className="sc-links">
      {items.map((x, i) => (
        <Fragment key={x.key}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <button type="button" className={x.cls ? `tl ${x.cls}` : "tl"} onClick={x.onClick} dir={x.dir}>
            {x.label}
          </button>
        </Fragment>
      ))}
    </p>
  );
}

/** Types itself in (3 characters / 18 ms) when new; screen readers get the whole text at once. */
function Typed({ text, animate }: { text: string; animate: boolean }) {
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

export function SanaChat() {
  const { s, lang, dir, toggleLang } = useLang();
  const { open, pending, anchor } = useSana();
  const { setFilter, openWork, scrollTo } = usePage();
  const { run, label } = useAgentActions();
  const [msgs, setMsgs] = useState<Msg[]>(loadChat);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null); // the answer being typed in
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const [box, setBox] = useState<{ left: number; top: number; maxH: number } | null>(null);
  const [peek, setPeek] = useState<Peek>(null);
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

  // Where the text goes: beside the spark (reading direction first), inside the screen, at most 420 px wide.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (phone()) return setBox(null);
      const W = innerWidth, H = innerHeight, gap = 28;
      const before = anchor.x - gap - WIDTH, after = anchor.x + gap;
      let left = dir === "rtl" ? before : after;
      if (left < 16 || left + WIDTH > W - 16) left = dir === "rtl" ? after : before;
      left = Math.max(16, Math.min(W - 16 - WIDTH, left));
      const top = Math.max(80, Math.min(H - 520, anchor.y - 200));
      setBox({ left, top, maxH: H - top - 24 });
      // The spark stands at the start of the text, by its first line.
      const startX = dir === "rtl" ? left + WIDTH + 22 : left - 22;
      dispatchEvent(new CustomEvent("sana-anchor", { detail: { x: Math.max(22, Math.min(W - 22, startX)), y: top + 12 } }));
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [open, anchor, dir]);

  // Keyboard: Ctrl/⌘ K toggles (the spark goes to the middle), "/" opens, Esc closes (a dialog above closes first).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closeSana();
        else openSana({}, null, { center: true });
      } else if (e.key === "/" && !typing && !open && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        openSana({}, null, { center: true });
      } else if (e.key === "Escape" && open && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        closeSana();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  // Opening: re-read the session (cleared → start afresh), focus the writing line, ask what was waiting.
  useEffect(() => {
    if (!open) {
      stopMic.current();
      return;
    }
    if (readStore("session", CHAT_KEY) === null) setMsgs([]);
    requestAnimationFrame(() => inputRef.current?.focus());
    const p = takePending();
    if (p?.match) startMatch();
    else if (p?.q) submit(p.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  // Down to the newest message.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    requestAnimationFrame(() => log.scrollTo({ top: log.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" }));
  }, [msgs, thinking, open, box]);

  /** Sana thinks 300–600 ms (her spark flickers), then answers with a flash. */
  const answer = (fn: () => number) => {
    const go = () => {
      setThinking(false);
      window.dispatchEvent(new CustomEvent("sana-spark", { detail: "answering" }));
      setFresh(fn());
    };
    if (reducedMotion()) return go();
    setThinking(true);
    window.dispatchEvent(new CustomEvent("sana-spark", { detail: "thinking" }));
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
    if (goes(a)) closeSana();
  };

  const runCommand = (c: Command) => {
    if (c.type === "filter") {
      setFilter(c.value);
      scrollTo("work");
    } else if (c.type === "scroll") scrollTo(c.target);
    else if (c.type === "open") openWork(c.id);
    else if (c.type === "download") download(CV_HREF);
    else toggleLang();
    if (c.type !== "download" && c.type !== "lang") closeSana();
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
  const sanaIds = msgs.filter((m) => m.from === "sana" && "kind" in m && (m.kind === "reply" || m.kind === "match")).map((m) => m.id);
  const keepFrom = sanaIds.length > 2 ? sanaIds[sanaIds.length - 2] : -1; // the last two answers stay in view
  const keepIdx = keepFrom < 0 ? 0 : Math.max(0, msgs.findIndex((m) => m.id === keepFrom) - 1);
  const last = sanaIds[sanaIds.length - 1];
  const nameAt = s.sana.line.indexOf(s.sana.lineName);
  const style = box ? { left: box.left, top: box.top, width: WIDTH, maxHeight: box.maxH } : undefined;
  const glow = box ? { left: box.left - 220, top: box.top - 200, width: WIDTH + 440, height: box.maxH + 400 } : undefined;

  return (
    <>
      <div className="sc-catch" onClick={closeSana} aria-hidden="true" />
      <div className={box ? "sc-glow" : "sc-glow phone"} style={glow} aria-hidden="true" />
      <section className={box ? "sana-chat" : "sana-chat phone"} style={style} role="dialog" aria-label={s.sana.label}>
        <button type="button" className="sc-x tl" onClick={closeSana} aria-label={s.query.close}>
          ✕
        </button>
        <p className="sc-line">
          {nameAt < 0 ? s.sana.line : (
            <>
              {s.sana.line.slice(0, nameAt)}
              <b>{s.sana.lineName}</b>
              {s.sana.line.slice(nameAt + s.sana.lineName.length)}
            </>
          )}
        </p>
        <p className="inspired">{s.sana.inspired}</p>

        <div ref={logRef} className="sc-log" aria-live="polite" aria-relevant="additions">
          {msgs.map((m, idx) => {
            const old = idx < keepIdx ? " old" : "";
            if (m.from === "you")
              return (
                <p key={m.id} className={"sc-you" + old} dir="auto">
                  <span className="sr-only">{s.query.you}: </span>
                  <bdi>{m.text}</bdi>
                </p>
              );
            if (m.kind === "command")
              return (
                <p key={m.id} className={(m.ok ? "cmd ok" : "cmd") + old}>
                  {m.ok ? `✓ ${m.label}` : m.label}
                </p>
              );
            if (m.kind === "form") return <MatchForm key={m.id} done={!!m.done} onMatch={(t) => runMatch(m.id, t)} />;
            const r = m.kind === "reply" ? m.reply : m.result;
            const actions = m.kind === "match" ? m.result.actions : m.reply.auto ? [] : m.reply.actions;
            const follow = m.kind === "reply" && m.id === last ? m.reply.followUps : [];
            const hasVoice = !!voiceFor(r.lang);
            return (
              <div key={m.id} className={"sc-ans" + old + (m.id === fresh ? " flash" : "")} dir={r.lang === "ar" ? "rtl" : "ltr"} lang={r.lang}>
                <p className="txt">
                  <Typed text={r.text} animate={m.id === fresh} />
                </p>
                {m.kind === "reply" && m.status && (
                  <p className="status" role="status">
                    {m.status}
                  </p>
                )}
                {r.projectIds.length > 0 && <WorkLinks ids={r.projectIds} onOpen={(id) => doAction({ type: "open", projectId: id }, m.id)} onPeek={setPeek} />}
                {(actions.length > 0 || hasVoice) && (
                  <Dots
                    items={[
                      ...actions.map((a, i) => ({ key: `a${i}`, label: label(a), cls: "gold", onClick: () => doAction(a, m.id) })),
                      ...(hasVoice ? [{ key: "read", label: speaking === m.id ? s.sana.stopReading : s.sana.readAloud, onClick: () => readAloud(m.id, r.text, r.lang) }] : []),
                    ]}
                  />
                )}
                {follow.length > 0 && <Dots items={follow.map((q) => ({ key: q, label: q, onClick: () => submit(q) }))} />}
              </div>
            );
          })}
          {thinking && (
            <p className="sc-typing">
              <Spark state="thinking" size={14} /> {s.sana.typing}
            </p>
          )}
        </div>

        {micNote && <p className="sc-note">{s.sana.micNote}</p>}
        <form className="sc-form" onSubmit={onSubmit} role="search">
          <label htmlFor="sc-q" className="sr-only">
            {s.query.label}
          </label>
          <input id="sc-q" ref={inputRef} autoComplete="off" maxLength={300} value={input} onChange={(e) => setInput(e.target.value)} placeholder={s.sana.ask} />
          {canListen() && (
            <button type="button" className={listening ? "sc-mic on" : "sc-mic"} onClick={toggleMic} aria-pressed={listening} aria-label={listening ? s.sana.micStop : s.sana.mic}>
              <MicIcon />
            </button>
          )}
          <button type="submit" className="sc-send" aria-label={s.sana.send}>
            {arrow}
          </button>
        </form>

        {msgs.length === 0 ? (
          <>
            <Dots items={SUGGESTIONS[lang].map((q) => ({ key: q, label: q, onClick: () => submit(q) }))} />
            <Dots items={QUICK_COMMANDS[lang].map((q) => ({ key: q, label: q, onClick: () => submit(q) }))} />
          </>
        ) : null}
        <Dots
          items={[
            { key: "tour", label: s.sana.tourBtn, cls: "gold", onClick: () => submit(s.sana.tourBtn) },
            { key: "match", label: s.sana.matchBtn, cls: "gold", onClick: startMatch },
            ...(msgs.length ? [{ key: "new", label: s.sana.newChat, onClick: newChat }] : []),
          ]}
        />
      </section>
      <PeekPic peek={peek} />
    </>
  );
}

/** Recruiter mode: a writing area with an underline only, growing with the text; matched locally, sent nowhere. */
function MatchForm({ done, onMatch }: { done: boolean; onMatch: (text: string) => void }) {
  const { s } = useLang();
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
        {s.sana.matchGo} {document.documentElement.dir === "rtl" ? "←" : "→"}
      </button>
    </form>
  );
}

/** Works named in an answer, as text links «name ←»; the picture shows on hover or focus. */
type Peek = { id: string; x: number; y: number } | null;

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

/** The picture of the work under the cursor, above its link (outside the scrolling log, so it is never cut). */
function PeekPic({ peek }: { peek: Peek }) {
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
