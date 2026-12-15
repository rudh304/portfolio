// The intro: «الكود يبني الموقع». No separate screen: the hero starts empty and a see-through code panel types six
// lines over it (3 characters every 16 ms). As each line is complete, the part it describes appears in its final
// place (setStage, read by the hero and the particle field): the name, the main line, the second line, the rose,
// Sana's box, the counters. Then the panel fades (last 400 ms) and the page is ready. About 4.5 s in total.
// Once per session; none with reduced motion (both handled in src/lib/scene.ts). Scrolling, a key, or a touch
// during it finishes it at once (everything shown) without blocking the scroll. The panel sits beside the hero
// text, on the side opposite it (left in Arabic, right in English), as wide as that free space allows; on phones,
// or where there is no room beside the text, at the bottom of the screen. Below 768 px it would cover Sana's box
// and the counters, so it goes as soon as <sana /> is typed (the last line still reveals the counters).

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";
import { textEdge } from "../lib/layout";
import { getStage, INTRO_KEY, setReady, setStage, STAGES } from "../lib/scene";
import { writeStore } from "../lib/storage";

const START = 250; // ms before the first character
const TICK = 16; // ms per 3 characters
const GAP = 120; // ms between lines
const FADE = 400; // the panel fades in the last 400 ms
/** Time each part takes to appear after its line, before the next line starts (the rose blooms longest). */
const HOLD = [400, 450, 300, 850, 350, 300];
const NARROW = "(max-width: 767px)";
const MIN_SIDE = 260; // narrower than this beside the text: the panel goes to the bottom

/** A line split into tags and text, for colouring. */
const parts = (line: string) => line.split(/(<[^>]+>)/).filter(Boolean);

export function Intro() {
  const { s, t } = useLang();
  const [active] = useState(() => getStage() < STAGES);
  const [line, setLine] = useState(0); // lines fully typed
  const [chars, setChars] = useState(0); // characters typed in the current line
  const [fading, setFading] = useState(false);
  const [away, setAway] = useState(false); // hidden early on narrow screens
  const [gone, setGone] = useState(!active);
  const done = useRef(false);
  const [side, setSide] = useState<number | null>(null); // panel width beside the text, or null = at the bottom

  // Measure the free space beside the hero text (again once the fonts are in, and on resize).
  useLayoutEffect(() => {
    if (!active) return;
    const fit = () => {
      if (matchMedia("(max-width: 760px)").matches) return setSide(null);
      const edge = textEdge("#hero .who, #hero .name", innerWidth, document.documentElement.dir === "ltr");
      const free = (edge ?? 0) - 48;
      setSide(free >= MIN_SIDE ? Math.min(560, free) : null);
    };
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [active]);

  const LINES = [`<h1>${t(PROFILE.name)}</h1>`, `<p>${s.intro.tag}</p>`, `<p>${s.intro.sub}</p>`, "<rose bloom />", "<sana />", "<stats />"];

  const finish = (instant: boolean) => {
    if (done.current) return;
    done.current = true;
    writeStore("session", INTRO_KEY, "1");
    setReady();
    document.body.classList.remove("intro");
    setFading(true);
    setTimeout(() => setGone(true), instant ? 250 : FADE);
  };

  useEffect(() => {
    if (!active) return;
    document.body.classList.add("intro");
    // The visitor moves on: show everything now, and let the scroll happen.
    const now = () => finish(true);
    const opts = { passive: true } as const;
    addEventListener("wheel", now, opts);
    addEventListener("touchmove", now, opts);
    addEventListener("scroll", now, opts);
    addEventListener("keydown", now);
    return () => {
      removeEventListener("wheel", now);
      removeEventListener("touchmove", now);
      removeEventListener("scroll", now);
      removeEventListener("keydown", now);
      document.body.classList.remove("intro");
    };
  }, [active]);

  // Typing, line by line; a finished line reveals its part, which gets its moment before the next line.
  useEffect(() => {
    if (!active || done.current) return;
    let id: ReturnType<typeof setTimeout>;
    if (line >= LINES.length) {
      id = setTimeout(() => setFading(true), HOLD[STAGES - 1]);
    } else if (chars < LINES[line].length) {
      id = setTimeout(() => setChars((c) => c + 3), line === 0 && chars === 0 ? START : TICK);
    } else {
      setStage(line + 1);
      if (line + 1 === 5 && matchMedia(NARROW).matches) setAway(true);
      id = setTimeout(() => {
        setLine((l) => l + 1);
        setChars(0);
      }, line === LINES.length - 1 ? 0 : HOLD[line] + GAP);
    }
    return () => clearTimeout(id);
  }, [active, line, chars, LINES.length]);

  useEffect(() => {
    if (!fading || done.current) return;
    const id = setTimeout(() => finish(false), FADE);
    return () => clearTimeout(id);
  }, [fading]);

  if (gone) return null;

  return (
    <div id="intro" className={(side ? "side" : "bottom") + (fading || away ? " out" : "")} aria-hidden="true">
      <pre id="code" style={side ? { width: side } : undefined}>
        {LINES.slice(0, Math.min(line + 1, LINES.length)).map((l, i) => {
          const text = i < line ? l : l.slice(0, chars);
          return (
            <span key={i} className="ln" dir="ltr">
              {parts(text).map((p, j) => (p.startsWith("<") ? <span key={j} className="tg">{p}</span> : <bdi key={j}>{p}</bdi>))}
              {i === line && !fading && <i />}
              {"\n"}
            </span>
          );
        })}
      </pre>
    </div>
  );
}
