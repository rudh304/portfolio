// Sana's place in the hero, under the two lines and the facts: no box, no frame, no background, at most 640 px wide.
// Her living petal (32 px, 28 on phones) and her line, the inspiration line (computers), and one writing line
// (underline only) whose placeholder takes turns with example questions every 4 s; the mic while it is in use, and
// her small petal to send. Her big petal is her menu (PetalFan.tsx): «جولة», «مهمة» and «اقتراحات» open out of it,
// and the page makes room under her line for them. Under the petal, «المس سَنا» / «اضغط سَنا» until it is first
// opened (once a session). Her latest answer since this page load is written right here (each load opens clean),
// with «المحادثة كاملة» (once the visitor has asked something this session) to open the whole conversation. While
// this place is on screen the moving spark hides, and Ctrl/⌘ K comes here.

import { useCallback, useEffect, useRef, useState } from "react";
import { FIRST_NEW_ID, useConversation } from "../lib/conversation";
import { useLang } from "../lib/i18n";
import { openSana, setHeroInView } from "../lib/sana";
import { readStore, writeStore } from "../lib/storage";
import { Answer, AskLine, PeekPic, useSanaMenu, type Peek } from "./SanaParts";
import { Petal, useSanaState } from "./Petal";
import { PetalFan } from "./PetalFan";

const HINT_KEY = "sana-menu-opened";

export function SanaHero({ visible }: { visible: boolean }) {
  const { s } = useLang();
  const c = useConversation();
  const state = useSanaState();
  const [peek, setPeek] = useState<Peek>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [phone] = useState(() => matchMedia("(max-width: 760px)").matches);
  const [touch] = useState(() => matchMedia("(hover: none)").matches);
  const [fan, setFan] = useState(false);
  const [sugg, setSugg] = useState(false);
  const [hint, setHint] = useState(() => readStore("session", HINT_KEY) !== "1");
  const petal = useRef<HTMLButtonElement>(null);
  const room = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeroInView(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => {
      io.disconnect();
      setHeroInView(false);
    };
  }, []);

  const toggle = () => {
    setFan((f) => !f);
    if (hint) {
      setHint(false);
      writeStore("session", HINT_KEY, "1");
    }
  };
  const closeFan = useCallback((refocus: boolean) => {
    setFan(false);
    if (refocus) petal.current?.focus();
  }, []);
  const closeSugg = useCallback((refocus: boolean) => {
    setSugg(false);
    if (refocus) petal.current?.focus();
  }, []);
  const items = useSanaMenu(c.startTasks, () => setSugg(true));
  // The rose's gold petal (RoseIndex.tsx) opens her menu too.
  useEffect(() => {
    const on = () => {
      setFan(true);
      setHint(false);
      writeStore("session", HINT_KEY, "1");
    };
    addEventListener("sana-menu-open", on);
    return () => removeEventListener("sana-menu-open", on);
  }, []);

  const nameAt = s.sana.line.indexOf(s.sana.lineName);
  const lastSana = [...c.msgs].reverse().find((m) => m.from === "sana" && m.id >= FIRST_NEW_ID);

  return (
    <div ref={ref} className={visible ? "sana-hero on" : "sana-hero"}>
      <p className="sh-line">
        <span className="sh-petal-wrap">
          <button
            ref={petal}
            type="button"
            className="sh-petal"
            onClick={toggle}
            aria-expanded={fan}
            aria-controls="sh-fan"
            aria-label={s.sana.menu.label}
          >
            <Petal size={32} state={state} beacon />
            {hint && (
              <span className="sh-hint" aria-hidden="true">
                {touch ? s.sana.menu.hintTouch : s.sana.menu.hint}
              </span>
            )}
          </button>
          <PetalFan id="sh-fan" open={fan} items={items} trigger={petal} mode="flow" room={room} onClose={closeFan} />
        </span>
        <span>
          {nameAt < 0 ? s.sana.line : (
            <>
              {s.sana.line.slice(0, nameAt)}
              <b>{s.sana.lineName}</b>
              {s.sana.line.slice(nameAt + s.sana.lineName.length)}
            </>
          )}
        </span>
      </p>
      <div ref={room} className="pfan-room" aria-hidden="true" />
      <p className="inspired sh-inspired">{s.sana.inspired}</p>

      <AskLine
        id="sh-q"
        big
        prompts={[s.sana.askOrTask, ...(phone ? s.sana.promptsPhone : s.sana.prompts)]}
        onSubmit={c.submit}
        menu={sugg}
        onMenuClose={closeSugg}
      />

      <div className="sh-answer" aria-live="polite">
        {c.thinking && (
          <p className="sc-typing">
            <Petal state="thinking" size={20} /> {s.sana.typing}
          </p>
        )}
        {!c.thinking && lastSana && (
          <Answer
            key={lastSana.id}
            m={lastSana}
            fresh={lastSana.id === c.fresh}
            last
            label={c.label}
            onAction={c.doAction}
            onAsk={c.submit}
            onMatch={c.runMatch}
            onPeek={setPeek}
          />
        )}
        {c.msgs.some((m) => m.from === "you") && (
          <button type="button" className="tl sh-full" onClick={(e) => openSana({}, e.currentTarget, { center: true })}>
            {s.sana.fullChat}
          </button>
        )}
      </div>
      <PeekPic peek={peek} />
    </div>
  );
}
