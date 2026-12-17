// «النقاط التي وجدتُها»: four real findings from her work, one at a time, with no box. A gold dot that flashes, the
// number in El Messiri (gold), the sentence in Alexandria (paper), «اكشف القصة ←» in teal; under them four small dots
// for the order (the current one gold). The whole finding is one button that opens its story (a case study or a
// work's viewer). Computers: under the two lines. Phones: under the rose, so the rose keeps the first screen.
//   • every 5 s the next one fades and rises in, and the dot flashes
//   • pointing at it, touching it or focusing it pauses that; 4 s after it is left, it goes on. Keyboard focus (a
//     screen reader's too) stops it for good: the visitor moves with the dots
//   • a horizontal swipe (touch) goes to the next or previous one; a tap opens it
//   • the four dots are buttons (44×44 targets), «الاكتشاف 2 من 4»
//   • a carousel region; its live announcements are on only while it is not turning by itself (so a screen reader is
//     not interrupted every 5 s)
//   • reduced motion: no turning by itself, no swipe; the first finding, and the dots

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";

/** Where each finding goes, in the order of the copy (i18n hero.findings.items). */
const TARGETS: { kind: "case" | "work"; id: string }[] = [
  { kind: "case", id: "taif-rose" },
  { kind: "work", id: "ai-journey" },
  { kind: "case", id: "rasin-center" },
  { kind: "work", id: "jarir-loyalty" },
];

const TURN = 5000;
const RESUME = 4000;
const SWIPE = 40;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Findings({ className = "" }: { className?: string }) {
  const { s, dir } = useLang();
  const f = s.hero.findings;
  const { openCase, openWork } = usePage();
  const total = f.items.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(() => reducedMotion()); // for good: reduced motion, or keyboard focus
  const resume = useRef<ReturnType<typeof setTimeout>>(undefined);
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const swiped = useRef(false);
  const turning = !paused && !stopped;

  const go = useCallback((n: number) => setI(((n % total) + total) % total), [total]);

  // Turning by itself.
  useEffect(() => {
    if (!turning) return;
    const t = setInterval(() => setI((x) => (x + 1) % total), TURN);
    return () => clearInterval(t);
  }, [turning, total]);
  useEffect(() => () => clearTimeout(resume.current), []);

  const pause = () => {
    clearTimeout(resume.current);
    setPaused(true);
  };
  const leave = () => {
    clearTimeout(resume.current);
    resume.current = setTimeout(() => setPaused(false), RESUME);
  };

  const open = () => {
    const t = TARGETS[i];
    if (t.kind === "case") openCase(t.id);
    else openWork(t.id);
  };

  const item = f.items[i];
  return (
    <section
      className={`finds ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={f.label}
      onPointerEnter={(e) => e.pointerType === "mouse" && pause()}
      onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
      onFocus={(e) => {
        pause();
        if ((e.target as HTMLElement).matches(":focus-visible")) setStopped(true);
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && leave()}
    >
      {/* Every finding laid in the same place, unseen, so the tallest one sets the height: turning never moves the
          page below it. */}
      <div className="fd-stage" aria-live={turning ? "off" : "polite"}>
        {f.items.map((it, n) => (
          <div key={`size-${n}`} className="fd-slide fd-sizer" aria-hidden="true">
            <span className="fd-head">
              <i className="fd-dot" />
              <b className="fd-num num">{it.num}</b>
            </span>
            <span className="fd-body">
              <span className="fd-text">{it.text}</span> <span className="fd-more">{f.more}</span>
            </span>
          </div>
        ))}
        <button
          key={i}
          type="button"
          className="fd-slide"
          aria-roledescription="slide"
          aria-label={`${f.dot.replace("{n}", String(i + 1)).replace("{total}", String(total))}: ${item.num} ${item.text} ${item.goes}`}
          onClick={() => {
            if (swiped.current) {
              swiped.current = false;
              return;
            }
            open();
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse") return;
            pause();
            swipe.current = { x: e.clientX, y: e.clientY, moved: false };
          }}
          onPointerMove={(e) => {
            const sw = swipe.current;
            if (!sw || reducedMotion()) return;
            const dx = e.clientX - sw.x;
            if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(e.clientY - sw.y) && !sw.moved) {
              sw.moved = true;
              swiped.current = true;
              // In reading direction: a swipe toward the start brings the next one.
              go(i + ((dx < 0) === (dir === "ltr") ? 1 : -1));
            }
          }}
          onPointerUp={() => {
            if (swipe.current) leave();
            swipe.current = null;
            setTimeout(() => (swiped.current = false), 400);
          }}
          onPointerCancel={() => {
            swipe.current = null;
            leave();
          }}
        >
          <span className="fd-head" aria-hidden="true">
            <i className="fd-dot" />
            <b className="fd-num num">{item.num}</b>
          </span>
          <span className="fd-body" aria-hidden="true">
            <span className="fd-text">{item.text}</span> <span className="fd-more">{f.more}</span>
          </span>
        </button>
      </div>
      <p className="fd-dots">
        {f.items.map((_, n) => (
          <button
            key={n}
            type="button"
            className={n === i ? "on" : undefined}
            aria-label={f.dot.replace("{n}", String(n + 1)).replace("{total}", String(total))}
            aria-current={n === i ? "true" : undefined}
            onClick={() => {
              go(n);
              pause();
              leave();
            }}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </p>
    </section>
  );
}
