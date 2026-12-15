// Sana's box in the hero, styled after design/prototype-v3.html but wired to the real agent (src/agent, the same
// engine as the Ctrl/⌘ K bar). Her spark thinks for 300–600 ms, then the answer arrives with a sweep of light and
// types itself in (3 characters / 18 ms), ending with a gold link to the right section or work.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ask, type AgentReply } from "../agent";
import { SECTIONS, type Action } from "../agent/knowledge";
import { download, useAgentActions } from "../lib/agentActions";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { Spark, type SparkState } from "./Spark";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SanaBox({ visible = true }: { visible?: boolean }) {
  const { s, lang, dir } = useLang();
  const { openWork, setFilter, scrollTo } = usePage();
  const { run } = useAgentActions();
  const [q, setQ] = useState("");
  const [reply, setReply] = useState<AgentReply | null>(null);
  const [shown, setShown] = useState(0); // characters of the answer typed so far
  const [spark, setSpark] = useState<SparkState>("calm");
  const [n, setN] = useState(0); // answers so far: restarts the sweep
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    clearInterval(timer.current);
    clearTimeout(wait.current);
  }, []);

  const answer = (question: string) => {
    const text = question.trim().slice(0, 300);
    if (!text) return;
    setQ(text);
    const r = ask(text);
    clearInterval(timer.current);
    clearTimeout(wait.current);
    if (reducedMotion()) {
      setReply(r);
      return setShown(r.text.length);
    }
    setReply(null);
    setSpark("thinking");
    wait.current = setTimeout(() => reveal(r), 300 + Math.random() * 300);
  };

  const reveal = (r: AgentReply) => {
    setReply(r);
    setN((x) => x + 1);
    setSpark("answering");
    wait.current = setTimeout(() => setSpark("calm"), 800);
    setShown(0);
    timer.current = setInterval(() => {
      setShown((n) => {
        if (n + 3 >= r.text.length) clearInterval(timer.current);
        return Math.min(r.text.length, n + 3);
      });
    }, 18);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    answer(q);
  };

  const arrow = dir === "rtl" ? "←" : "→";
  const link = reply && shown >= reply.text.length ? linkFor(reply) : null;

  function linkFor(r: AgentReply): { label: string; go: () => void } | null {
    const a: Action | undefined = r.actions[0];
    const workTitle = (id: string) => s.works[id as keyof typeof s.works]?.title ?? id;
    if (a?.type === "open") return { label: `${s.sana.goWork} ${workTitle(a.projectId)}`, go: () => openWork(a.projectId) };
    if (a?.type === "download") return { label: s.sana.goCv, go: () => download(a.href) };
    if (a?.type === "filter") return { label: s.sana.goFilter, go: () => { setFilter(a.value); scrollTo("work"); } };
    if (a?.type === "scroll") {
      if (a.target === "contact") return { label: s.sana.goContact, go: () => run(a) };
      const sec = a.target === "hero" ? null : SECTIONS.find((x) => x.id === a.target);
      return sec ? { label: `${s.sana.goSection} ${sec.name[lang]}`, go: () => run(a) } : null;
    }
    if (r.projectIds.length) return { label: `${s.sana.goWork} ${workTitle(r.projectIds[0])}`, go: () => openWork(r.projectIds[0]) };
    return { label: s.sana.goFilter, go: () => scrollTo("work") };
  }

  const line = s.sana.line;
  const nameAt = line.indexOf(s.sana.lineName);

  return (
    <div className={visible ? "ask on" : "ask"} role="search">
      <label htmlFor="sana-q">
        <Spark state={spark} size={18} />
        <span>
          {nameAt < 0 ? line : (
            <>
              {line.slice(0, nameAt)}
              <b>{s.sana.lineName}</b>
              {line.slice(nameAt + s.sana.lineName.length)}
            </>
          )}
        </span>
      </label>
      <p className="inspired">{s.sana.inspired}</p>
      <form onSubmit={onSubmit}>
        <input
          id="sana-q"
          autoComplete="off"
          maxLength={300}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={s.sana.placeholder}
        />
        <button type="submit" aria-label={s.sana.send}>
          {arrow}
        </button>
      </form>
      <div className="chips">
        {s.sana.chips.map((c) => (
          <button key={c} type="button" onClick={() => answer(c)}>
            {c}
          </button>
        ))}
      </div>
      <div key={n} className={n ? "ans flash" : "ans"} aria-live="polite" lang={reply?.lang} dir={reply ? (reply.lang === "ar" ? "rtl" : "ltr") : undefined}>
        {reply && reply.text.slice(0, shown)}
        {link && (
          <>
            {"\n"}
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                link.go();
              }}
            >
              {link.label} {arrow}
            </a>
          </>
        )}
      </div>
    </div>
  );
}
