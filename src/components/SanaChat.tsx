// Sana's floating conversation, written on the page beside her spark: no box, no frame, no border. A soft round ink
// gradient behind it (no edges) keeps it readable. Her line and the inspiration line, the whole conversation (the
// same one as her place in the hero: src/lib/conversation.ts), the writing line with its suggestions menu, then
// «محادثة جديدة» as a link. Her spark opens her menu of petals (PetalFan.tsx: «جولة», «مهمة», «اقتراحات») beside it,
// on the side where there is room; on phones the conversation rises to make room for it. The last two answers stay in view,
// older ones fade upward and scroll in place. Esc, a click outside the text, or «✕» closes it, and the spark goes
// back to following. Phones: full width above the spark, over a gradient from below.
// Opened from the spark, «المحادثة كاملة», or Ctrl/⌘ K / "/" when her place in the hero is off screen
// (otherwise those keys take you to the writing line there).

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { resyncConversation, useConversation } from "../lib/conversation";
import { useLang } from "../lib/i18n";
import { closeSana, heroInView, openSana, setChatFan, sparkEl, takePending, useSana } from "../lib/sana";
import { Answer, AskLine, PeekPic, useSanaMenu, type Peek } from "./SanaParts";
import { Petal } from "./Petal";
import { PetalFan } from "./PetalFan";

const WIDTH = 420;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => matchMedia("(max-width: 760px)").matches;

export function SanaChat() {
  const { s, dir } = useLang();
  const { open, pending, anchor, fan } = useSana();
  const c = useConversation();
  const [box, setBox] = useState<{ left: number; top: number; maxH: number } | null>(null);
  const [peek, setPeek] = useState<Peek>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLElement>(null);
  const [sugg, setSugg] = useState(false);
  const closeFan = useCallback((refocus: boolean) => {
    setChatFan(false);
    if (refocus) sparkEl.current?.focus();
  }, []);
  const closeSugg = useCallback((refocus: boolean) => {
    setSugg(false);
    if (refocus) sparkEl.current?.focus();
  }, []);
  const items = useSanaMenu(c.startTasks, () => setSugg(true));
  useEffect(() => {
    if (!open) setSugg(false);
  }, [open]);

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

  // Keyboard: Ctrl/⌘ K and "/" go to the writing line in the hero when it is on screen, otherwise they open this
  // conversation (the spark goes to the middle); Ctrl/⌘ K again closes it. Esc closes (a dialog above closes first).
  useEffect(() => {
    const toHero = () => {
      const q = document.getElementById("sh-q");
      if (!heroInView() || !q) return false;
      q.focus();
      return true;
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable]");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closeSana();
        else if (!toHero()) openSana({}, null, { center: true });
      } else if (e.key === "/" && !typing && !open && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        if (!toHero()) openSana({}, null, { center: true });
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
    if (!open) return;
    resyncConversation();
    requestAnimationFrame(() => inputRef.current?.focus());
    const p = takePending();
    if (p?.match) c.startMatch();
    else if (p?.q) c.submit(p.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  // Down to the newest message.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    requestAnimationFrame(() => log.scrollTo({ top: log.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" }));
  }, [c.msgs, c.thinking, open, box]);

  if (!open) return null;

  const { msgs } = c;
  const sanaIds = msgs.filter((m) => m.from === "sana" && "kind" in m && (m.kind === "reply" || m.kind === "match" || m.kind === "task")).map((m) => m.id);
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
      <section ref={chatRef} className={(box ? "sana-chat" : "sana-chat phone") + (fan ? " fan" : "")} style={style} role="dialog" aria-label={s.sana.label}>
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
            return (
              <Answer
                key={m.id}
                m={m}
                old={old}
                fresh={m.id === c.fresh}
                last={m.id === last}
                label={c.label}
                onAction={c.doAction}
                onAsk={c.submit}
                onMatch={c.runMatch}
                onPeek={setPeek}
              />
            );
          })}
          {c.thinking && (
            <p className="sc-typing">
              <Petal state="thinking" size={20} /> {s.sana.typing}
            </p>
          )}
        </div>

        <AskLine id="sc-q" prompts={[s.sana.ask]} onSubmit={c.submit} inputRef={inputRef} menu={sugg} onMenuClose={closeSugg} />

        {msgs.length > 0 && (
          <p className="sh-do">
            <button type="button" className="tl sh-match" onClick={c.newChat}>
              {s.sana.newChat}
            </button>
          </p>
        )}
      </section>
      <PetalFan
        id="sc-fan"
        open={fan}
        items={items}
        trigger={sparkEl}
        mode="fixed"
        onClose={closeFan}
        avoid={() => chatRef.current?.getBoundingClientRect() ?? null}
      />
      <PeekPic peek={peek} />
    </>
  );
}
