// Welcome screen, ported from design/prototype-v3.html. An ink screen types three lines of code (3 characters
// every 16 ms, blinking teal cursor), the code blurs away, three welcome lines appear for 2.7 s, then the screen
// fades and the page comes alive (setReady). 4–5 s in total; "Skip" is always there; once per session;
// with prefers-reduced-motion only the welcome lines show, for 2 s, without typing.

import { useCallback, useEffect, useRef, useState } from "react";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { setReady } from "../lib/scene";
import { readStore, writeStore } from "../lib/storage";

const SEEN_KEY = "intro-seen";

// Each line: [plain text typed out, highlighted HTML-free segments with their colour class]
type Seg = [text: string, cls?: "kw" | "fn" | "st" | "ok"];
const LINES: Seg[][] = [
  [["const", "kw"], [" visitor = "], ["connect", "fn"], ["();"]],
  [["await", "kw"], [" portfolio."], ["load", "fn"], ["("], ['"raghd"', "st"], [");   "], ["✓ ready", "ok"]],
  [["visitor."], ["welcome", "fn"], ["();"]],
];
const plain = (line: Seg[]) => line.map(([s]) => s).join("");

type Phase = "typing" | "fading" | "hello" | "out" | "gone";

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Intro() {
  const { t } = useLang();
  const [seen] = useState(() => readStore("session", SEEN_KEY) === "1");
  const [rm] = useState(reducedMotion);
  const [phase, setPhase] = useState<Phase>(seen ? "gone" : rm ? "hello" : "typing");
  const [line, setLine] = useState(0); // lines fully typed
  const [chars, setChars] = useState(0); // characters typed in the current line
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    writeStore("session", SEEN_KEY, "1");
    setReady();
    setPhase("out");
    setTimeout(() => setPhase("gone"), 900);
  }, []);

  // Returning visitors this session: no welcome screen at all.
  useEffect(() => {
    if (seen) setReady();
  }, [seen]);

  // Reduced motion: the welcome lines alone, for 2 s.
  useEffect(() => {
    if (!rm || seen) return;
    const id = setTimeout(finish, 2000);
    return () => clearTimeout(id);
  }, [rm, seen, finish]);

  // Typing: three characters every 16 ms; 150 ms between lines; starts after 300 ms.
  useEffect(() => {
    if (phase !== "typing") return;
    let id: ReturnType<typeof setTimeout>;
    if (line >= LINES.length) {
      id = setTimeout(() => setPhase("fading"), 250);
    } else {
      const len = plain(LINES[line]).length;
      const first = line === 0 && chars === 0;
      if (chars < len) id = setTimeout(() => setChars((c) => c + 3), first ? 300 : 16);
      else
        id = setTimeout(() => {
          setLine((l) => l + 1);
          setChars(0);
        }, 150);
    }
    return () => clearTimeout(id);
  }, [phase, line, chars]);

  // Code blurs away (0.4 s), then the welcome lines stay 2.7 s.
  useEffect(() => {
    if (phase === "fading") {
      const id = setTimeout(() => setPhase("hello"), 400);
      return () => clearTimeout(id);
    }
    if (phase === "hello" && !rm) {
      const id = setTimeout(finish, 2700);
      return () => clearTimeout(id);
    }
  }, [phase, rm, finish]);

  // Esc skips too.
  useEffect(() => {
    if (phase === "gone" || phase === "out") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [phase, finish]);

  if (phase === "gone") return null;

  const typed = LINES.slice(0, line);
  const current = line < LINES.length ? plain(LINES[line]).slice(0, chars) : null;
  const helloOn = phase === "hello" || phase === "out";

  return (
    <div id="intro" className={phase === "out" ? "out" : ""} aria-live="polite">
      {!rm && (
        <div id="code" className={phase === "typing" ? "" : "gone"} aria-hidden="true">
          {typed.map((l, i) => (
            <span key={i}>
              {l.map(([s, cls], j) => (
                <span key={j} className={cls}>
                  {s}
                </span>
              ))}
              {"\n"}
            </span>
          ))}
          {current !== null && <span>{current}</span>}
          {phase === "typing" && <i />}
        </div>
      )}
      <div id="hello" className={helloOn ? "on" : ""} aria-hidden={!helloOn}>
        <b>{t(UI.helloTitle)}</b>
        <span className="l1">{t(UI.helloLine1)}</span>
        <span className="l2">
          {t(UI.helloLine2)}
          <em>{t(UI.helloLine2Gold)}</em>.
        </span>
      </div>
      <button id="skip" type="button" onClick={finish}>
        {t(UI.skipIntro)}
      </button>
    </div>
  );
}
