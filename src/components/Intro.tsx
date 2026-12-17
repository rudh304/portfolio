// The intro: the whole page is a code editor. On ink, with dim line numbers, a large IBM Plex Mono types her real
// profile (2 characters every 35 ms, 300 ms between lines, a blinking teal caret, syntax colours). Nothing of the
// site shows meanwhile. Then, at the same pace, a greeting by the visitor's own clock (src/lib/greeting.ts):
//   const now = new Date().getHours();
//   greet(now < 12 ? "صباح الخير" : "مساء الخير");
//   // صباح الخير؛ سبقكَ الضوء إلى هنا.        (evening: «مساء الخير؛ في العتمة تتّضح الومضة.»)
// A point of light runs along the greeting from its start to its end (right to left in Arabic, line by line where it
// wraps) in 0.9 s; the letters it passes glow, then settle in paper. Morning: a gold light over grey letters.
// Evening: the letters start faint and come out behind a teal light. Then Sana's petal shows at the end of the line
// and flashes once; the greeting stays 1.5 s, and the code fades with a blur and a slight shrink (700 ms). Only then
// the site appears in order (REVEAL in src/lib/scene.ts): the rose blooms, the name word by word, the two lines, the
// findings, the top bar, Sana's spark. About 14 s of code and greeting, then 2 s for the site.
// Once per session (scene.ts); no skip button. Scrolling, a key or a touch during it shows the site at once rather
// than blocking the visitor. Reduced motion: no code, no typing, no light: the greeting alone fades in whole, stays,
// fades out, and the site is there. Screen readers hear the greeting's sentence once (the code is hidden from them).

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROFILE } from "../data/profile";
import { flashEl } from "../lib/flash";
import { dayPart, type DayPart } from "../lib/greeting";
import { useLang } from "../lib/i18n";
import { getStage, INTRO_KEY, REVEAL, setReady, setStage, STAGES } from "../lib/scene";
import { writeStore } from "../lib/storage";
import { Petal } from "./Petal";

const START = 400; // ms before the first character
const STEP = 2; // characters per tick
const TICK = 35; // ms per tick
const GAP = 300; // ms between lines
const FADE = 700; // the code fades out
const SWEEP = 900; // the light along the greeting
const HOLD = 1500; // the greeting stays, Sana's petal flashing at its end
const STILL_HOLD = 2100; // reduced motion: the greeting, faded in, stays this long
const BAND = 44; // px of glowing letters behind the light
const SAY_FOR = 5000; // the sentence stays for screen readers after the code has gone
/** After the code has gone: when each part of the site appears (ms). */
const SHOW: [number, number][] = [
  [0, REVEAL.rose],
  [450, REVEAL.name],
  [1000, REVEAL.lines],
  [1400, REVEAL.stats],
  [1750, REVEAL.bars],
  [2050, REVEAL.spark],
];

type Tok = { t: string; c?: "c-kw" | "c-fn" | "c-st" | "c-cm" | "c-tg" };
const TOKEN = /(\/\/.*$)|("[^"]*"?)|\b(const|let|return|new|while)\b|([A-Za-z_]\w*)(?=\()|(<\/?[a-z0-9]+(?:\s[^>]*)?\/?>?)/g;

/** Colours a (possibly half-typed) line: keywords rose, functions teal, strings gold, comments grey. */
function tokens(line: string): Tok[] {
  const out: Tok[] = [];
  let at = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index! > at) out.push({ t: line.slice(at, m.index) });
    out.push({ t: m[0], c: m[1] ? "c-cm" : m[2] ? "c-st" : m[3] ? "c-kw" : m[4] ? "c-fn" : "c-tg" });
    at = m.index! + m[0].length;
  }
  if (at < line.length) out.push({ t: line.slice(at) });
  return out;
}
const AR = /[؀-ۿ]/;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const COMMENT = "// ";

export function Intro() {
  const { s, t, lang } = useLang();
  const [active] = useState(() => getStage() < STAGES);
  const [still] = useState(reducedMotion);
  const [part] = useState<DayPart>(() => dayPart(new Date().getHours()));
  const [line, setLine] = useState(() => 0); // lines fully typed
  const [chars, setChars] = useState(0); // characters typed in the current line
  const [out, setOut] = useState(false); // the code is fading away
  const [gone, setGone] = useState(!active);
  const [sweepAt, setSweepAt] = useState<number | null>(null); // when the light starts along the greeting
  const [said, setSaid] = useState(""); // the greeting, for screen readers
  const [saying, setSaying] = useState(active);
  const done = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const q = (v: string) => `"${v}"`;
  const g = s.intro.greet;
  const sentence = part === "morning" ? g.lineMorning : g.lineEvening;
  const GREETING = ["const now = new Date().getHours();", `greet(now < 12 ? ${q(g.morning)} : ${q(g.evening)});`, `${COMMENT}${sentence}`];
  const LINES = still
    ? GREETING
    : [
        "// raghdalmrshdi.com",
        "const raghd = {",
        `  major: ${q(t(PROFILE.major))},`,
        `  tools: [${["Power BI", "Excel", "DAX", "Power Query"].map(q).join(", ")}],`,
        `  builds: [${s.intro.builds.map(q).join(", ")}],`,
        "};",
        "",
        `const sana = new Agent({ name: ${q(s.sana.name)}, light: ${q(s.intro.light)} });`,
        "const story = data.find(point => point.changes);",
        "",
        "while (curious) ask(question.notYetAsked);",
        "",
        `render(<h1>${t(PROFILE.name)}</h1>);`,
        "render(<rose bloom />);",
        "render(<sana />);",
        ...GREETING,
      ];
  const GREET_LINE = LINES.length - 1;

  /** The site appears: part by part after the code fades ("flow"), all at once ("now": the visitor scrolled or
   * pressed a key), or all at once after a quiet fade ("calm": reduced motion). */
  const reveal = (mode: "flow" | "now" | "calm") => {
    if (done.current) return;
    done.current = true;
    writeStore("session", INTRO_KEY, "1");
    timers.current.forEach(clearTimeout);
    setOut(true);
    const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, mode === "now" ? 0 : ms));
    later(FADE, () => setGone(true));
    later(FADE + SAY_FOR, () => setSaying(false));
    for (const [ms, st] of SHOW) {
      later(FADE + (mode === "calm" ? 0 : ms), () => {
        setStage(st);
        if (st >= REVEAL.bars) document.body.classList.remove("intro");
        if (st === STAGES) setReady();
      });
    }
  };

  useEffect(() => {
    if (!active) return;
    document.body.classList.add("intro");
    const now = () => reveal("now");
    const opts = { passive: true } as const;
    addEventListener("wheel", now, opts);
    addEventListener("touchmove", now, opts);
    addEventListener("keydown", now);
    return () => {
      removeEventListener("wheel", now);
      removeEventListener("touchmove", now);
      removeEventListener("keydown", now);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Typing: 2 characters every 35 ms, 300 ms between lines; then the light along the greeting, the greeting stays,
  // and the code goes. Driven by the clock (not by chained timers, which drift by a render each tick).
  useEffect(() => {
    if (!active) return;
    if (still) {
      // Reduced motion: the greeting whole, at once; it stays, then fades.
      setLine(LINES.length);
      timers.current.push(setTimeout(() => setSaid(sentence), 300));
      timers.current.push(setTimeout(() => reveal("calm"), STILL_HOLD));
      return;
    }
    const starts: number[] = [];
    let at = START;
    for (const l of LINES) {
      starts.push(at);
      at += Math.ceil(l.length / STEP) * TICK + GAP;
    }
    const end = at - GAP;
    const t0 = performance.now();
    let raf = 0;
    let swept = false;
    let told = false;
    const frame = (now: number) => {
      if (done.current) return;
      const e = now - t0;
      if (e >= end + SWEEP + HOLD) return reveal("flow");
      let i = starts.findIndex((s, k) => e < (starts[k + 1] ?? Infinity) && e >= s);
      if (i < 0) i = 0;
      const typed = e < starts[0] ? 0 : Math.min(LINES[i].length, Math.floor((e - starts[i]) / TICK + 1) * STEP);
      // A finished line waits for the next one with the caret at its end; past the last line, all are typed.
      setLine(e >= end ? LINES.length : i);
      setChars(typed);
      if (!told && i === GREET_LINE && e >= starts[i]) {
        told = true;
        setSaid(sentence);
      }
      if (!swept && e >= end) {
        swept = true;
        setSweepAt(t0 + end);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const rtl = lang === "ar";
  const shown = LINES.slice(0, Math.min(line + 1, LINES.length));
  return (
    <>
      {!gone && (
        <div id="intro" className={(out ? "out" : "") + (still ? " still" : "")} aria-hidden="true" lang={lang}>
          <ol id="code" dir="ltr">
            {shown.map((l, i) => {
              const text = i < line ? l : l.slice(0, chars);
              const caret = i === line && <i className="caret" />;
              if (i === GREET_LINE && i < line)
                return (
                  <li key={i}>
                    <span className="ln">{i + 1}</span>
                    <GreetLine sentence={sentence} rtl={rtl} part={part} sweepAt={sweepAt} still={still} />
                  </li>
                );
              return (
                <li key={i}>
                  <span className="ln">{i + 1}</span>
                  {i === GREET_LINE ? (
                    // The greeting while it is typed: the comment mark, then the sentence (grey, or faint at night).
                    <code>
                      <span className="c-cm">{text.slice(0, COMMENT.length)}</span>
                      <bdi dir={rtl ? "rtl" : "ltr"} className={`gl-base gl-${part}`}>
                        {text.slice(COMMENT.length)}
                      </bdi>
                      {caret}
                    </code>
                  ) : (
                    <code>
                      {tokens(text).map((k, j) =>
                        AR.test(k.t) ? (
                          <bdi key={j} className={k.c}>{k.t}</bdi>
                        ) : k.c ? (
                          <span key={j} className={k.c}>{k.t}</span>
                        ) : (
                          <Fragment key={j}>{k.t}</Fragment>
                        ),
                      )}
                      {caret}
                    </code>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {saying && (
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      )}
    </>
  );
}

type Line = { l: number; r: number; t: number; b: number };
const EMPTY = "path('M0 0Z')";
const box = (l: number, t: number, r: number, b: number) => `M${l.toFixed(1)} ${(t - 6).toFixed(1)}H${r.toFixed(1)}V${(b + 6).toFixed(1)}H${l.toFixed(1)}Z`;
const clip = (parts: string[]) => (parts.length ? `path('${parts.join(" ")}')` : EMPTY);

/** The typed greeting with its light: the sentence three times in the same place (as typed, settled, glowing), each
 * one whole text so Arabic letters stay joined; the light only moves the regions the settled and glowing copies show. */
function GreetLine({ sentence, rtl, part, sweepAt, still }: { sentence: string; rtl: boolean; part: DayPart; sweepAt: number | null; still: boolean }) {
  const code = useRef<HTMLElement>(null);
  const base = useRef<HTMLElement>(null);
  const settled = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLElement>(null);
  const petal = useRef<HTMLSpanElement>(null);
  const [petalOn, setPetalOn] = useState(still);

  /** The sentence's lines (it may wrap), in the code's own pixels, top to bottom. */
  const lines = (): Line[] => {
    const c = code.current!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(base.current!);
    const out: Line[] = [];
    for (const r of [...range.getClientRects()].filter((r) => r.width > 0).sort((a, b) => a.top - b.top)) {
      const ln = { l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: r.bottom - c.top };
      const last = out[out.length - 1];
      if (last && Math.abs(last.t - ln.t) < 4) {
        last.l = Math.min(last.l, ln.l);
        last.r = Math.max(last.r, ln.r);
        last.b = Math.max(last.b, ln.b);
      } else out.push(ln);
    }
    return out;
  };

  // The light: from the sentence's start to its end in 0.9 s, line after line.
  useEffect(() => {
    if (still || sweepAt === null) return;
    let raf = 0;
    const frame = (now: number) => {
      const ls = lines();
      const p = Math.min(1, Math.max(0, (now - sweepAt) / SWEEP));
      let d = p * ls.reduce((a, ln) => a + ln.r - ln.l, 0);
      const shown: string[] = [];
      let front: { x: number; ln: Line } | null = null;
      for (const ln of ls) {
        const w = ln.r - ln.l;
        if (d >= w || p >= 1) {
          shown.push(box(ln.l - 2, ln.t, ln.r + 2, ln.b));
          d -= w;
          continue;
        }
        const x = rtl ? ln.r - d : ln.l + d;
        front = { x, ln };
        shown.push(rtl ? box(x, ln.t, ln.r + 2, ln.b) : box(ln.l - 2, ln.t, x, ln.b));
        break;
      }
      settled.current!.style.clipPath = clip(shown);
      if (front) {
        const { x, ln } = front;
        glow.current!.style.clipPath = clip([rtl ? box(x, ln.t, Math.min(x + BAND, ln.r + 2), ln.b) : box(Math.max(x - BAND, ln.l - 2), ln.t, x, ln.b)]);
        dot.current!.style.transform = `translate(${x}px, ${(ln.t + ln.b) / 2}px)`;
        dot.current!.style.opacity = "1";
      } else {
        glow.current!.style.clipPath = EMPTY;
        dot.current!.style.opacity = "0";
      }
      if (p < 1) raf = requestAnimationFrame(frame);
      else setPetalOn(true);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sweepAt, still]);

  // Sana's petal, as big as the code's letters, beside the line's end: after it on the right (an Arabic sentence ends
  // on its left, against the «//»), or just under it where the line fills the width. It flashes once (not with
  // reduced motion).
  const [size, setSize] = useState(18);
  useLayoutEffect(() => setSize(Math.round(parseFloat(getComputedStyle(code.current!).fontSize) * 0.9)), []);
  useLayoutEffect(() => {
    if (!petalOn) return;
    const el = petal.current!;
    const ls = lines();
    const last = ls[ls.length - 1];
    if (!last) return;
    const width = code.current!.offsetWidth;
    const mid = (last.t + last.b) / 2 - size / 2;
    const [x, y] = last.r + 8 + size <= width ? [last.r + 8, mid] : [Math.max(0, Math.min(width, last.r) - size), last.b + 2];
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (!still) flashEl(el.querySelector("svg"), "beat");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petalOn]);

  const dir = rtl ? "rtl" : "ltr";
  return (
    <code ref={code} className="gl">
      <span className="c-cm">{COMMENT}</span>
      <bdi ref={base} dir={dir} className={`gl-base gl-${part}`}>
        {sentence}
      </bdi>
      <span ref={settled} className="gl-layer gl-settled" style={{ clipPath: still ? "none" : EMPTY }}>
        <span className="gl-ghost">{COMMENT}</span>
        <bdi dir={dir}>{sentence}</bdi>
      </span>
      <span ref={glow} className={`gl-layer gl-glow gl-${part}`} style={{ clipPath: EMPTY }}>
        <span className="gl-ghost">{COMMENT}</span>
        <bdi dir={dir}>{sentence}</bdi>
      </span>
      <i ref={dot} className={`gl-dot gl-${part}`} />
      <span ref={petal} className={petalOn ? "gl-petal on" : "gl-petal"}>
        <Petal size={size} />
      </span>
    </code>
  );
}
