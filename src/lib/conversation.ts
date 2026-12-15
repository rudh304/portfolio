// Sana's one conversation, shared by her place in the hero (src/components/SanaHero.tsx) and her floating
// conversation (src/components/SanaChat.tsx): the messages (kept for the session in sessionStorage), whether she is
// thinking, and which answer is being typed in. useConversation() gives both places the same actions.

import { useSyncExternalStore } from "react";
import { ask, matchJob, type AgentReply, type JobMatch } from "../agent/engine";
import type { Action } from "../agent/knowledge";
import type { Command } from "../data/commands";
import { CV_HREF } from "../data/profile";
import { copyText, download, useAgentActions } from "./agentActions";
import { looksLikeCommand, parseCommand } from "./commands";
import { useLang } from "./i18n";
import { filterLabel, usePage } from "./page";
import { closeSana, startTour } from "./sana";
import { readStore, writeStore } from "./storage";

export type MsgBody =
  | { from: "you"; text: string }
  | { from: "sana"; kind: "reply"; reply: AgentReply; status?: string }
  | { from: "sana"; kind: "command"; label: string; ok: boolean }
  | { from: "sana"; kind: "form"; done?: boolean }
  | { from: "sana"; kind: "match"; result: JobMatch };
export type Msg = { id: number } & MsgBody;

const CHAT_KEY = "sana-chat";
const NAV_NAMES = ["gold", "data", "work", "skills", "certs", "contact"] as const;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function load(): Msg[] {
  try {
    const m = JSON.parse(readStore("session", CHAT_KEY) ?? "[]");
    return Array.isArray(m) ? m : [];
  } catch {
    return [];
  }
}

type State = { msgs: Msg[]; thinking: boolean; fresh: number | null };
let state: State = { msgs: load(), thinking: false, fresh: null };
let nextId = Math.max(0, ...state.msgs.map((m) => m.id)) + 1;
/** The first message of this page load: Sana's place in the hero shows nothing older. */
export const FIRST_NEW_ID = nextId;
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  if (patch.msgs) writeStore("session", CHAT_KEY, JSON.stringify(state.msgs.slice(-40)));
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const push = (m: MsgBody) => {
  const id = nextId++;
  set({ msgs: [...state.msgs, { ...m, id } as Msg] });
  return id;
};
const patch = (id: number, p: { status?: string; done?: boolean }) =>
  set({ msgs: state.msgs.map((m) => (m.id === id ? ({ ...m, ...p } as Msg) : m)) });

/** The session was cleared while the page stayed open: start afresh rather than write the old messages back. */
export function resyncConversation() {
  if (readStore("session", CHAT_KEY) === null && state.msgs.length) set({ msgs: [] });
}

/** Sana thinks 300–600 ms (her petal flickers), then answers with a flash. */
function answer(fn: () => number) {
  const go = () => {
    dispatchEvent(new CustomEvent("sana-state", { detail: "answering" }));
    const id = fn();
    set({ thinking: false, fresh: id });
  };
  if (reducedMotion()) return go();
  set({ thinking: true });
  dispatchEvent(new CustomEvent("sana-state", { detail: "thinking" }));
  setTimeout(go, 300 + Math.random() * 300);
}

/** Navigation actions close the floating conversation (the page moves). */
const goes = (a: Action) => a.type !== "download" && a.type !== "copy" && a.type !== "link" && a.type !== "match";

export function useConversation() {
  const snap = useSyncExternalStore(subscribe, () => state);
  const { s, lang, toggleLang } = useLang();
  const { setFilter, openWork, scrollTo } = usePage();
  const { run, label } = useAgentActions();

  function startMatch() {
    set({ msgs: state.msgs.map((m) => ("kind" in m && m.kind === "form" ? { ...m, done: true } : m)) });
    answer(() => push({ from: "sana", kind: "form" }));
  }

  function doAction(a: Action, msgId: number) {
    if (a.type === "copy") {
      void copyText(a.value).then((ok) => patch(msgId, { status: ok ? `✓ ${s.sana.copied}` : `${s.sana.copyFailed} ${a.value}` }));
      return;
    }
    if (a.type === "match") return startMatch();
    if (a.type === "tour") return startTour();
    run(a);
    if (goes(a)) closeSana();
  }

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
      const name = c.target === "hero" ? s.nav.home : s.nav.links[c.target as (typeof NAV_NAMES)[number]];
      return `${s.query.actionScroll}: ${name ?? c.target}`;
    }
    if (c.type === "open") return `${s.query.actionOpen}: ${s.works[c.id as keyof typeof s.works]?.title ?? c.id}`;
    if (c.type === "download") return s.commands.cv;
    return s.commands.lang;
  };

  function submit(text: string) {
    const q = text.trim().slice(0, 300);
    if (!q) return;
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

  function runMatch(formId: number, text: string) {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    if (!words) return;
    patch(formId, { done: true });
    push({ from: "you", text: `${s.sana.matchYou} (${words} ${s.sana.words})` });
    const result = matchJob(text, lang);
    answer(() => push({ from: "sana", kind: "match", result }));
  }

  const newChat = () => set({ msgs: [], fresh: null });

  return { ...snap, submit, startMatch, runMatch, doAction, newChat, label };
}
