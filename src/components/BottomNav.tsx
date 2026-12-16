// Phones (< 760 px, where the top links are hidden): the bottom strip is a line of data. A thin line with the seven
// sections as dots (the hero first, in reading direction); the current one is bigger (10 px), teal and glowing, with
// its name under it; the others are small grey dots. The line fills with teal from the first dot to the current one
// as a progress bar, following the scroll smoothly (--nav-p, written by src/lib/scene.ts). The first time the strip
// appears in a session, every name shows for 2 s and then folds away. Sliding a finger along the line (a scrubber)
// shows the name of the dot under it, above it in 14 px; lifting the finger goes there. Every dot has an invisible
// 44×44 target at least. Sana's spark rests at the end of the strip, after the line.

import { useEffect, useRef, useState } from "react";
import { useLang } from "../lib/i18n";
import { goToSection, SECTION_IDS } from "../lib/page";
import { REVEAL, useScene, useStage } from "../lib/scene";
import { readStore, writeStore } from "../lib/storage";

const NAMES_KEY = "nav-names-shown";
const LAST = SECTION_IDS.length - 1;

export function BottomNav() {
  const { s, dir } = useLang();
  const scene = useScene();
  const stage = useStage();
  const line = useRef<HTMLDivElement>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const scrubbed = useRef(false); // a lifted finger already went there: the click that follows does nothing
  const [names, setNames] = useState(false);

  // The names, once a session, as soon as the strip shows.
  useEffect(() => {
    if (stage < REVEAL.bars || readStore("session", NAMES_KEY) === "1") return;
    writeStore("session", NAMES_KEY, "1");
    setNames(true);
    const t = setTimeout(() => setNames(false), 2000);
    return () => clearTimeout(t);
  }, [stage >= REVEAL.bars]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = (id: (typeof SECTION_IDS)[number]) => (id === "hero" ? s.nav.home : s.nav.links[id]);
  const short = (id: (typeof SECTION_IDS)[number]) => (id === "hero" ? s.nav.home : (s.nav.short[id as keyof typeof s.nav.short] ?? s.nav.links[id]));

  /** The dot nearest a finger's x on the line. */
  const at = (x: number) => {
    const r = line.current!.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (x - r.left) / r.width));
    return Math.round((dir === "rtl" ? 1 - f : f) * LAST);
  };

  return (
    <nav className={names ? "bottom-nav names" : "bottom-nav"} aria-label={s.nav.sections}>
      <div
        ref={line}
        className="bn-line"
        onPointerDown={(e) => {
          scrubbed.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          setScrub(at(e.clientX));
        }}
        onPointerMove={(e) => scrub !== null && setScrub(at(e.clientX))}
        onPointerUp={(e) => {
          if (scrub === null) return;
          const i = at(e.clientX);
          setScrub(null);
          scrubbed.current = true;
          setTimeout(() => (scrubbed.current = false), 400);
          goToSection(SECTION_IDS[i], { push: true });
        }}
        onPointerCancel={() => setScrub(null)}
      >
        <span className="bn-track" aria-hidden="true" />
        <span className="bn-fill" aria-hidden="true" />
        <ol>
          {SECTION_IDS.map((id, i) => {
            const on = scene === id;
            return (
              <li key={id} style={{ insetInlineStart: `${(i / LAST) * 100}%` }} className={scrub === i ? "scrub" : undefined}>
                <a
                  href={`#${id}`}
                  aria-label={label(id)}
                  aria-current={on ? "true" : undefined}
                  className={on ? "on" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (scrubbed.current) {
                      scrubbed.current = false;
                      return;
                    }
                    goToSection(id, { push: true });
                  }}
                >
                  <span className="bn-dot" aria-hidden="true" />
                  <span className="bn-name" aria-hidden="true">
                    {short(id)}
                  </span>
                  {scrub === i && (
                    <span className="bn-scrub" aria-hidden="true">
                      {short(id)}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
