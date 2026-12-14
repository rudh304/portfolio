// The always-visible query bar. Known commands run instantly; anything else is answered by the local agent
// (src/agent), with the works it relied on as clickable cards and its page actions as buttons. ⌘K / Ctrl+K opens it.

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ask, SUGGESTIONS, type AgentReply } from "../agent";
import { SECTIONS, type Action } from "../agent/knowledge";
import { QUICK_COMMANDS, type Command } from "../data/commands";
import { CV_HREF, PROFILE } from "../data/profile";
import { KINDS, workById } from "../data/projects";
import { UI } from "../data/ui";
import { looksLikeCommand, parseCommand } from "../lib/commands";
import { useLang } from "../lib/i18n";
import { filterLabel, usePage } from "../lib/page";
import type { Theme } from "../lib/theme";
import { setPanelOpen, usePanelOpen, useVisit, visit } from "../lib/visit";
import { Icon } from "./icons/Icon";
import { Logo } from "./Logo";

type Exchange = { id: number; q: string } & ({ kind: "agent"; reply: AgentReply } | { kind: "command"; label: string; ok: boolean });

const AUTO_RUN = new Set(["section", "cv"]); // agent intents whose actions run without a click
const isMac = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform);

export function QueryBar({
  inspect,
  toggleInspect,
  theme,
  toggleTheme,
}: {
  inspect: boolean;
  toggleInspect: () => void;
  theme: Theme;
  toggleTheme: () => void;
}) {
  const { t, lang, toggleLang } = useLang();
  const { setFilter, setGroup, openWork, scrollTo } = usePage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [chat, setChat] = useState<Exchange[]>([]);
  const [flash, setFlash] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  // ⌘K / Ctrl+K and "/" focus the bar; Esc and outside clicks close the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      } else if (e.key === "/" && !typing && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [chat]);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(""), 2400);
    return () => clearTimeout(id);
  }, [flash]);

  const close = () => setOpen(false);

  const download = (href: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = "";
    a.click();
  };

  const runAction = (a: Action) => {
    if (a.type === "filter") {
      setFilter(a.value);
      scrollTo("work");
    } else if (a.type === "open") openWork(a.projectId);
    else if (a.type === "scroll") scrollTo(a.target);
    else download(a.href);
    if (a.type !== "download") close();
  };

  const runCommand = (c: Command) => {
    switch (c.type) {
      case "filter":
        setFilter(c.value);
        scrollTo("work");
        break;
      case "group":
        setGroup(c.value);
        scrollTo("work");
        break;
      case "scroll":
        scrollTo(c.target);
        break;
      case "open":
        openWork(c.id);
        break;
      case "download":
        download(CV_HREF);
        break;
      case "inspect":
        toggleInspect();
        break;
      case "theme":
        toggleTheme();
        break;
      case "lang":
        toggleLang();
        break;
    }
  };

  const commandLabel = (c: Command): string => {
    if (c.type === "filter") return c.value ? `${t(UI.actionFilter)}: ${t(filterLabel(c.value))}` : t(UI.all);
    if (c.type === "group") return `${t(UI.groupBy)}: ${t(UI.groups[c.value])}`;
    if (c.type === "scroll") return `${t(UI.actionScroll)}: ${t(UI.sections[c.target as keyof typeof UI.sections])}`;
    if (c.type === "open") return `${t(UI.actionOpen)}: ${t(workById(c.id)!.name)}`;
    if (c.type === "download") return t(UI.actionDownload);
    if (c.type === "inspect") return t(UI.inspect);
    if (c.type === "theme") return t(theme === "dark" ? UI.themeToLight : UI.themeToDark);
    return t(UI.langSwitchLabel);
  };

  const actionLabel = (a: Action): string => {
    if (a.type === "filter") return `${t(UI.actionFilter)}: ${t(filterLabel(a.value))}`;
    if (a.type === "open") return `${t(UI.actionOpen)}: ${t(workById(a.projectId)!.name)}`;
    if (a.type === "scroll") return `${t(UI.actionScroll)}: ${t(SECTIONS.find((s) => s.id === a.target)?.name ?? { ar: a.target, en: a.target })}`;
    return t(UI.actionDownload);
  };

  const submit = (text: string) => {
    const q = text.trim().slice(0, 300);
    if (!q) return;
    const id = nextId.current++;
    const cmd = parseCommand(q);
    setInput("");

    if (cmd) {
      const label = commandLabel(cmd);
      setChat((c) => [...c, { id, q, kind: "command", label, ok: true }]);
      runCommand(cmd);
      setFlash(`✓ ${label}`);
      close();
      inputRef.current?.blur();
      return;
    }
    if (looksLikeCommand(q)) {
      setChat((c) => [...c, { id, q, kind: "command", label: t(UI.commandFailed), ok: false }]);
      return;
    }

    const reply = ask(q);
    visit.askedQuestion();
    setChat((c) => [...c, { id, q, kind: "agent", reply }]);
    if (AUTO_RUN.has(reply.intent)) reply.actions.forEach(runAction);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(input);
  };

  const chip = (text: string, mono = false) => (
    <button
      key={text}
      type="button"
      onClick={() => submit(text)}
      className={`rounded-full border border-line px-3 py-1 text-sm transition hover:border-data hover:text-data ${mono ? "mono text-xs" : ""}`}
      dir={mono ? "ltr" : undefined}
    >
      {text}
    </button>
  );

  return (
    <div ref={rootRef} className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 md:gap-3 md:px-8">
        <a href="#top" className="shrink-0 rounded-md" aria-label={t(PROFILE.name)}>
          <Logo size={30} bloom />
        </a>

        <form onSubmit={onSubmit} role="search" className="relative min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">{t(UI.queryLabel)}</label>
          <Icon name="query" size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-data rtl:-scale-x-100" />
          <input
            id="q"
            ref={inputRef}
            type="text"
            autoComplete="off"
            maxLength={300}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => e.key === "Escape" && (close(), inputRef.current?.blur())}
            placeholder={`${t(UI.askSuggestions)}…`}
            role="combobox"
            aria-autocomplete="none"
            aria-expanded={open}
            aria-controls="q-panel"
            className="h-10 w-full rounded-lg border border-line bg-surface ps-10 pe-16 text-sm placeholder:text-muted focus:border-data focus:outline-none"
          />
          <kbd className="mono pointer-events-none absolute end-2 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[10px] text-muted sm:block">
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </form>

        <VisitButton />
        <button
          onClick={toggleInspect}
          aria-pressed={inspect}
          title={t(UI.inspect)}
          className={`shrink-0 rounded-md border p-2 transition ${inspect ? "border-data bg-data/15 text-data" : "border-line text-muted hover:text-text"}`}
        >
          <Icon name="inspect" size={18} />
          <span className="sr-only">{t(UI.inspect)}</span>
        </button>
        <button onClick={toggleTheme} className="shrink-0 rounded-md border border-line p-2 text-muted hover:text-text" title={t(theme === "dark" ? UI.themeToLight : UI.themeToDark)}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
          <span className="sr-only">{t(theme === "dark" ? UI.themeToLight : UI.themeToDark)}</span>
        </button>
        <button onClick={toggleLang} className="mono shrink-0 rounded-md border border-line px-2.5 py-1.5 text-sm text-muted hover:text-text" aria-label={t(UI.langSwitchLabel)}>
          {t(UI.langSwitch)}
        </button>
      </div>

      {/* Status line for commands (visible briefly, announced to screen readers) */}
      <p role="status" className="pointer-events-none absolute inset-x-0 top-full flex justify-center">
        {flash && <span className="intro-in mt-2 rounded-full bg-gold px-3 py-1 text-xs font-medium text-ink shadow-lg">{flash}</span>}
      </p>

      {open && (
        <div
          id="q-panel"
          className="absolute inset-x-2 top-full mt-2 max-h-[min(70dvh,560px)] overflow-y-auto rounded-xl border border-line bg-surface shadow-2xl md:inset-x-auto md:start-1/2 md:w-[min(42rem,92vw)] md:-translate-x-1/2 md:rtl:translate-x-1/2"
        >
          {chat.length > 0 && (
            <div ref={logRef} className="space-y-4 border-b border-line p-4" aria-live="polite">
              {chat.map((x) => (
                <Fragment key={x.id}>
                  <p className="ms-auto w-fit max-w-[85%] rounded-lg rounded-se-sm bg-surface-2 px-3 py-1.5 text-sm" dir="auto">
                    <bdi>{x.q}</bdi>
                    <span className="sr-only"> ({t(UI.you)})</span>
                  </p>
                  {x.kind === "command" ? (
                    <p className={`mono text-xs ${x.ok ? "text-data" : "text-accent"}`}>{x.ok ? `✓ ${x.label}` : x.label}</p>
                  ) : (
                    <AgentAnswer reply={x.reply} onAction={runAction} actionLabel={actionLabel} onOpen={(id) => (openWork(id), close())} />
                  )}
                </Fragment>
              ))}
            </div>
          )}

          <div className="space-y-3 p-4">
            <div>
              <p className="mb-2 text-xs text-muted">{t(UI.askSuggestions)}</p>
              <div className="flex flex-wrap gap-2">{SUGGESTIONS[lang].map((s) => chip(s))}</div>
            </div>
            <div>
              <p className="mb-2 text-xs text-muted">{t(UI.quickCommands)}</p>
              <div className="flex flex-wrap gap-2">{QUICK_COMMANDS[lang].map((s) => chip(s, /^[a-z]/i.test(s)))}</div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-[11px] text-muted">
              <span>{t(UI.agentNote)}</span>
              {chat.length > 0 && (
                <button type="button" onClick={() => setChat([])} className="shrink-0 underline underline-offset-2 hover:text-text">
                  {t(UI.clearChat)}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Opens «لوحة زيارتك» on wide screens (smaller screens have it in the section strip). Shows sections seen. */
function VisitButton() {
  const { t } = useLang();
  const open = usePanelOpen();
  const v = useVisit();
  return (
    <button
      onClick={() => setPanelOpen(!open)}
      aria-expanded={open}
      aria-controls="visit-panel"
      title={t(UI.visitExpand)}
      className={`hidden shrink-0 items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition xl:inline-flex ${open ? "border-data bg-data/15 text-data" : "border-line text-muted hover:text-text"}`}
    >
      <Icon name="spark" size={18} />
      <span className="num">
        {v.seen.length}/{SECTIONS.length}
      </span>
      <span className="sr-only">{t(UI.visitTitle)}</span>
    </button>
  );
}

function AgentAnswer({
  reply,
  onAction,
  actionLabel,
  onOpen,
}: {
  reply: AgentReply;
  onAction: (a: Action) => void;
  actionLabel: (a: Action) => string;
  onOpen: (id: string) => void;
}) {
  const { t } = useLang();
  const actions = AUTO_RUN.has(reply.intent) ? [] : reply.actions;
  return (
    <div className="space-y-3" dir={reply.lang === "ar" ? "rtl" : "ltr"} lang={reply.lang}>
      <p className="flex items-center gap-1.5 text-[11px] text-data">
        <Icon name="agent" size={14} /> {t(UI.agentName)}
      </p>
      <p className="text-sm leading-relaxed whitespace-pre-line">
        <Linkified text={reply.text} />
      </p>

      {reply.projectIds.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] text-muted">{t(UI.basedOn)}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {reply.projectIds.map((id) => {
              const w = workById(id);
              if (!w) return null;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onOpen(id)}
                    className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-bg p-2 text-start transition hover:border-data"
                  >
                    <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: `linear-gradient(${w.colors[1]}, ${w.colors[0]})` }} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t(w.name)}</span>
                      <span className="block truncate text-[11px] text-muted">{t(KINDS[w.kind])}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onAction(a)}
              className="inline-flex items-center gap-1.5 rounded-md bg-data/15 px-2.5 py-1 text-xs text-data transition hover:bg-data/25"
            >
              <Icon name="chevron" size={12} className="rtl:-scale-x-100" /> {actionLabel(a)}
            </button>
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
          <a key={i} {...(part.startsWith("http") ? { href: part, target: "_blank", rel: "noopener noreferrer" } : { href: `mailto:${part}` })} className="text-data underline underline-offset-2" dir="ltr">
            {part}
          </a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
