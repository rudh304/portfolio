// Top bar, from design/prototype-v3.html: logo and name, «اسأل سَنا» (also Ctrl/⌘ K or "/"), section links
// (the current one turns gold), and the language button. Transparent at the top; after 40 px of scrolling it gets
// its own blurred background so headings pass under it, not through it. Known commands run instantly; anything else is
// answered by Sana (src/agent), with the works she relied on as cards and her page actions as buttons.

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ask, SUGGESTIONS, type AgentReply } from "../agent";
import { CV_HREF, PROFILE } from "../data/profile";
import { QUICK_COMMANDS, type Command } from "../data/commands";
import { workById } from "../data/projects";
import { download, useAgentActions } from "../lib/agentActions";
import { looksLikeCommand, parseCommand } from "../lib/commands";
import { useLang } from "../lib/i18n";
import { filterLabel, usePage } from "../lib/page";
import { useScene } from "../lib/scene";
import { Logo } from "./Logo";
import { Spark } from "./Spark";

type Exchange = { id: number; q: string } & ({ kind: "agent"; reply: AgentReply } | { kind: "command"; label: string; ok: boolean });

const AUTO_RUN = new Set(["section", "cv"]); // intents whose actions run without a click
const isMac = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform);
export const NAV_IDS = ["gold", "data", "work", "skills", "certs", "contact"] as const;

export function TopBar() {
  const { s, t, lang, toggleLang } = useLang();
  const { setFilter, openWork, scrollTo } = usePage();
  const { run, label: actionLabel } = useAgentActions();
  const scene = useScene();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [input, setInput] = useState("");
  const [chat, setChat] = useState<Exchange[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  const openPanel = () => {
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const close = () => setOpen(false);

  // ⌘K / Ctrl+K and "/" open the panel; Esc and outside clicks close it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openPanel();
      } else if (e.key === "/" && !typing && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        openPanel();
      } else if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && close();
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [chat]);

  const runCommand = (c: Command) => {
    if (c.type === "filter") {
      setFilter(c.value);
      scrollTo("work");
    } else if (c.type === "scroll") scrollTo(c.target);
    else if (c.type === "open") openWork(c.id);
    else if (c.type === "download") download(CV_HREF);
    else toggleLang();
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

  const submit = (text: string) => {
    const q = text.trim().slice(0, 300);
    if (!q) return;
    const id = nextId.current++;
    const cmd = parseCommand(q);
    setInput("");
    if (cmd) {
      setChat((c) => [...c, { id, q, kind: "command", label: commandLabel(cmd), ok: true }]);
      runCommand(cmd);
      if (cmd.type !== "download") close();
      return;
    }
    if (looksLikeCommand(q)) {
      setChat((c) => [...c, { id, q, kind: "command", label: s.query.commandFailed, ok: false }]);
      return;
    }
    const reply = ask(q);
    setChat((c) => [...c, { id, q, kind: "agent", reply }]);
    if (AUTO_RUN.has(reply.intent)) reply.actions.forEach(run);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(input);
  };

  return (
    <div ref={rootRef} className={scrolled ? "topbar scrolled" : "topbar"}>
      <nav aria-label={s.nav.primary}>
        <a href="#hero" className="brand" aria-label={t(PROFILE.name)}>
          <Logo size={24} bloom />
          <span aria-hidden="true">{t(PROFILE.name)}</span>
        </a>
        <ul className="links-nav">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} className={scene === id ? "on" : undefined} aria-current={scene === id ? "location" : undefined}>
                {s.nav.links[id]}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="ask-btn" onClick={() => (open ? close() : openPanel())} aria-expanded={open} aria-controls="sana-panel">
          <Spark size={14} />
          {s.query.open}
          <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <button type="button" className="lang-btn" onClick={toggleLang} aria-label={s.nav.langLabel}>
          {s.nav.lang}
        </button>
      </nav>

      {open && (
        <div id="sana-panel" className="sana-panel" role="dialog" aria-label={s.query.label}>
          <form onSubmit={onSubmit} role="search">
            <label htmlFor="q" className="sr-only">{s.query.label}</label>
            <input
              id="q"
              ref={inputRef}
              autoComplete="off"
              maxLength={300}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={s.query.placeholder}
            />
            <button type="button" className="x" onClick={close} aria-label={s.query.close}>✕</button>
          </form>

          {chat.length > 0 && (
            <div ref={logRef} className="log" aria-live="polite">
              {chat.map((x) => (
                <Fragment key={x.id}>
                  <p className="q" dir="auto">
                    <bdi>{x.q}</bdi>
                    <span className="sr-only"> ({s.query.you})</span>
                  </p>
                  {x.kind === "command" ? (
                    <p className={x.ok ? "cmd ok" : "cmd"}>{x.ok ? `✓ ${x.label}` : x.label}</p>
                  ) : (
                    <Answer reply={x.reply} onAction={(a) => { run(a); if (a.type !== "download") close(); }} actionLabel={actionLabel} onOpen={(id) => { openWork(id); close(); }} />
                  )}
                </Fragment>
              ))}
            </div>
          )}

          <div className="sugg">
            <p>{s.query.suggestions}</p>
            <div className="chips">
              {SUGGESTIONS[lang].map((q) => (
                <button key={q} type="button" onClick={() => submit(q)}>{q}</button>
              ))}
            </div>
            <p>{s.query.quickCommands}</p>
            <div className="chips">
              {QUICK_COMMANDS[lang].map((q) => (
                <button key={q} type="button" onClick={() => submit(q)} dir={/^[a-z]/i.test(q) ? "ltr" : undefined}>{q}</button>
              ))}
            </div>
            <div className="foot">
              <span>{s.query.note}</span>
              {chat.length > 0 && (
                <button type="button" onClick={() => setChat([])}>{s.query.clearChat}</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Answer({ reply, onAction, actionLabel, onOpen }: {
  reply: AgentReply;
  onAction: (a: AgentReply["actions"][number]) => void;
  actionLabel: (a: AgentReply["actions"][number]) => string;
  onOpen: (id: string) => void;
}) {
  const { s } = useLang();
  const actions = AUTO_RUN.has(reply.intent) ? [] : reply.actions;
  return (
    <div className="a" dir={reply.lang === "ar" ? "rtl" : "ltr"} lang={reply.lang}>
      <p className="who">{s.sana.name}</p>
      <p className="txt"><Linkified text={reply.text} /></p>
      {reply.projectIds.length > 0 && (
        <>
          <p className="based">{s.query.basedOn}</p>
          <ul className="cards">
            {reply.projectIds.map((id) => {
              const w = workById(id);
              const tx = s.works[id as keyof typeof s.works];
              if (!w || !tx) return null;
              return (
                <li key={id}>
                  <button type="button" onClick={() => onOpen(id)} style={{ ["--hue" as string]: w.hue }}>
                    <b>{tx.title}</b>
                    <small>{tx.label}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {actions.length > 0 && (
        <div className="acts">
          {actions.map((a, i) => (
            <button key={i} type="button" onClick={() => onAction(a)}>{actionLabel(a)}</button>
          ))}
        </div>
      )}
    </div>
  );
}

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
