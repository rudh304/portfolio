// The intro: the whole page is a code editor. On ink, with dim line numbers, a large IBM Plex Mono types her real
// profile (2 characters every 35 ms, 300 ms between lines, a blinking teal caret, syntax colours). Nothing of the
// site shows meanwhile. After the last line: a 600 ms pause, the code fades with a blur and a slight shrink (700 ms),
// and only then the site appears in order (REVEAL in src/lib/scene.ts): the rose blooms, the name word by word, the
// two lines, the counters, the top bar, Sana's spark. About 10 s of code, then 2 s for the site.
// Once per session; none with reduced motion (both in scene.ts); no skip button. Scrolling, a key or a touch
// during it shows the site at once rather than blocking the visitor.

import { Fragment, useEffect, useRef, useState } from "react";
import { PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";
import { getStage, INTRO_KEY, REVEAL, setReady, setStage, STAGES } from "../lib/scene";
import { writeStore } from "../lib/storage";

const START = 400; // ms before the first character
const STEP = 2; // characters per tick
const TICK = 35; // ms per tick
const GAP = 300; // ms between lines
const PAUSE = 600; // after the last line
const FADE = 700; // the code fades out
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

export function Intro() {
  const { s, t, lang } = useLang();
  const [active] = useState(() => getStage() < STAGES);
  const [line, setLine] = useState(0); // lines fully typed
  const [chars, setChars] = useState(0); // characters typed in the current line
  const [out, setOut] = useState(false); // the code is fading away
  const [gone, setGone] = useState(!active);
  const done = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const q = (v: string) => `"${v}"`;
  const LINES = [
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
  ];

  /** The site appears part by part; `now` = all at once (the visitor scrolled or pressed a key). */
  const reveal = (now: boolean) => {
    if (done.current) return;
    done.current = true;
    writeStore("session", INTRO_KEY, "1");
    timers.current.forEach(clearTimeout);
    setOut(true);
    const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, now ? 0 : ms));
    later(FADE, () => setGone(true));
    for (const [ms, st] of SHOW) {
      later(FADE + ms, () => {
        setStage(st);
        if (st >= REVEAL.bars) document.body.classList.remove("intro");
        if (st === STAGES) setReady();
      });
    }
  };

  useEffect(() => {
    if (!active) return;
    document.body.classList.add("intro");
    const now = () => reveal(true);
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

  // Typing: 2 characters every 35 ms, 300 ms between lines; then a pause and the code goes. Driven by the clock
  // (not by chained timers, which drift by a render each tick), so the code takes its ~10 s.
  useEffect(() => {
    if (!active) return;
    const starts: number[] = [];
    let at = START;
    for (const l of LINES) {
      starts.push(at);
      at += Math.ceil(l.length / STEP) * TICK + GAP;
    }
    const end = at - GAP;
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      if (done.current) return;
      const e = now - t0;
      if (e >= end + PAUSE) return reveal(false);
      let i = starts.findIndex((s, k) => e < (starts[k + 1] ?? Infinity) && e >= s);
      if (i < 0) i = 0;
      const typed = e < starts[0] ? 0 : Math.min(LINES[i].length, Math.floor((e - starts[i]) / TICK + 1) * STEP);
      // A finished line waits for the next one with the caret at its end; past the last line, all are typed.
      setLine(e >= end ? LINES.length : i);
      setChars(typed);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (gone) return null;

  const shown = LINES.slice(0, Math.min(line + 1, LINES.length));
  return (
    <div id="intro" className={out ? "out" : undefined} aria-hidden="true" lang={lang}>
      <ol id="code" dir="ltr">
        {shown.map((l, i) => {
          const text = i < line ? l : l.slice(0, chars);
          return (
            <li key={i}>
              <span className="ln">{i + 1}</span>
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
                {i === line && <i className="caret" />}
              </code>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
