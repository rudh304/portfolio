// Sana's place in the hero, under the two lines and the counters: no box, no frame, no background, at most
// 640 px wide. Her living petal (32 px, 28 on phones) and her line, the inspiration line, a wide writing line
// (underline only) whose example question changes every 4 s, with the mic, the suggestions and the send arrow; then
// «خذني في جولة» in gold and «طابقي ملفها مع وظيفتي» as a link. Her latest answer since this page load is written
// right here (each load opens clean), with «المحادثة كاملة» (once the visitor has asked something this session) to
// open the whole conversation. While this place is on screen the moving spark hides, and Ctrl/⌘ K comes here.

import { useEffect, useRef, useState } from "react";
import { FIRST_NEW_ID, useConversation } from "../lib/conversation";
import { useLang } from "../lib/i18n";
import { openSana, setHeroInView, startTour } from "../lib/sana";
import { Answer, AskLine, PeekPic, type Peek } from "./SanaParts";
import { Petal, useSanaState } from "./Petal";

export function SanaHero({ visible }: { visible: boolean }) {
  const { s } = useLang();
  const c = useConversation();
  const state = useSanaState();
  const [peek, setPeek] = useState<Peek>(null);
  const ref = useRef<HTMLDivElement>(null);
  const [phone] = useState(() => matchMedia("(max-width: 760px)").matches);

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

  const nameAt = s.sana.line.indexOf(s.sana.lineName);
  const lastSana = [...c.msgs].reverse().find((m) => m.from === "sana" && m.id >= FIRST_NEW_ID);

  return (
    <div ref={ref} className={visible ? "sana-hero on" : "sana-hero"}>
      <p className="sh-line">
        <Petal size={32} state={state} />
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
      <p className="inspired sh-inspired">{s.sana.inspired}</p>

      <AskLine id="sh-q" big prompts={phone ? s.sana.promptsPhone : s.sana.prompts} onSubmit={c.submit} />

      <p className="sh-do">
        <button type="button" className="sh-tour" onClick={startTour}>
          <Petal size={20} /> {s.sana.tourBtn}
        </button>
        <button type="button" className="tl sh-match" onClick={c.startMatch}>
          {s.sana.matchBtn}
        </button>
      </p>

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
