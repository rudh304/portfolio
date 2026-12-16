// The hero, from design/prototype-v3.html: the name word by word (never letter by letter, so connected Arabic
// letters stay whole), the two lines, the counters with the co-op badge (as big counters on roomy computer screens,
// otherwise as one line of text: FactsLine), and Sana's place (SanaHero.tsx). No buttons: «لنصنع شيئًا معًا» is in
// the contact section. Each part appears in turn once the intro has gone (REVEAL in src/lib/scene.ts); the counters
// only start once they are shown.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PROJECTS } from "../agent/knowledge";
import { PROFILE } from "../data/profile";
import { WORKS } from "../data/projects";
import { fmt, useLang } from "../lib/i18n";
import { REVEAL, useScene, useStage } from "../lib/scene";
import { FIELDS } from "./ParticleField";
import { SanaHero } from "./SanaHero";

const PLATFORMS = PROJECTS.filter((p) => p.categories.includes("web") && !p.categories.includes("ai")).length;
const STATS = [
  { key: "gpa", value: parseFloat(PROFILE.gpa), decimals: 2 },
  { key: "works", value: WORKS.length, decimals: 0 },
  { key: "fields", value: FIELDS.filter((f) => f.count > 0).length, decimals: 0 },
  { key: "platforms", value: PLATFORMS, decimals: 0 },
] as const;

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up from 0 (1.8 s, ease-out) once `start` is true. */
function useCount(target: number, start: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (reducedMotion()) return setV(target);
    let raf = 0;
    const t0 = performance.now();
    const f = (now: number) => {
      const p = Math.min(1, (now - t0) / 1800);
      setV(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target, start]);
  return v;
}

function Stat({ value, decimals, label, start }: { value: number; decimals: number; label: string; start: boolean }) {
  const v = useCount(value, start);
  return (
    <div>
      <b className="num" aria-hidden="true">{fmt(v, decimals)}</b>
      <span className="sr-only">{fmt(value, decimals)}</span>
      <small>{label}</small>
    </div>
  );
}

/** A count for the line of text: the number only, read whole by screen readers from the line's own label. */
function Count({ value, decimals, start }: { value: number; decimals: number; start: boolean }) {
  return <b className="num">{fmt(useCount(value, start), decimals)}</b>;
}

/** The counters and the co-op badge as one line of text: «3.82 · 9 أعمال · 5 مجالات · 3 منصات · ● متاحة…». When it
 * wraps, the badge alone goes to the second line (and the «·» before it is dropped). */
function FactsLine({ className, start }: { className: string; start: boolean }) {
  const { s } = useLang();
  const ref = useRef<HTMLParagraphElement>(null);
  const [wrapped, setWrapped] = useState(false);
  useLayoutEffect(() => {
    const p = ref.current;
    if (!p) return;
    const nums = p.querySelector<HTMLElement>(".ln-nums")!;
    const badge = p.querySelector<HTMLElement>(".ln-avail")!;
    const check = () => setWrapped(badge.offsetTop > nums.offsetTop + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);
  const [gpa, ...rest] = STATS;
  return (
    <p ref={ref} className={wrapped ? `${className} wrapped` : className}>
      <span className="sr-only">{STATS.map((st) => `${fmt(st.value, st.decimals)} ${s.hero.stats[st.key]}`).join(s.hero.line.join)}. </span>
      <span className="ln-nums" aria-hidden="true">
        <Count value={gpa.value} decimals={gpa.decimals} start={start} />
        {rest.map((st) => (
          <span key={st.key}>
            <i className="ln-sep"> · </i>
            <Count value={st.value} decimals={st.decimals} start={start} /> {s.hero.line[st.key as keyof typeof s.hero.line]}
          </span>
        ))}
        <i className="ln-sep ln-last"> ·</i>
      </span>{" "}
      <span className="ln-avail">
        <i className="ln-dot" aria-hidden="true" />
        {s.hero.lineAvailable}
      </span>
    </p>
  );
}

export function Hero() {
  const { s, t } = useLang();
  const stage = useStage();
  const scene = useScene();
  const [touch] = useState(() => matchMedia("(hover: none)").matches);
  const on = (n: number, cls: string) => (stage >= n ? `${cls} on` : cls);
  const counting = stage >= REVEAL.stats;

  const name = t(PROFILE.name);
  const nameRef = useRef<HTMLHeadingElement>(null);

  // One paper-to-pink gradient across the whole name, measured on the words themselves (not the container). Each
  // word carries the same gradient, sized to the full name and shifted to its own place, so the words can still
  // rise one by one without breaking it (background-clip: text loses moving children on some browsers).
  useLayoutEffect(() => {
    const h = nameRef.current;
    if (!h) return;
    const fit = () => {
      const words = [...h.querySelectorAll<HTMLElement>("span")];
      const [first] = words;
      // On two lines (wide letters, narrow column) one gradient can't serve both: the first word is paper and
      // the second carries the gradient along its own line.
      if (words.some((w) => w.offsetTop !== first.offsetTop)) {
        for (const w of words) {
          w.style.setProperty("--gw", `${w.offsetWidth}px`);
          w.style.setProperty("--gx", "0px");
          w.style.backgroundImage = w === first ? "linear-gradient(#f6f2e9, #f6f2e9)" : "";
        }
        return;
      }
      const left = Math.min(...words.map((w) => w.offsetLeft));
      const right = Math.max(...words.map((w) => w.offsetLeft + w.offsetWidth));
      for (const w of words) {
        w.style.setProperty("--gw", `${right - left}px`);
        w.style.setProperty("--gx", `${left - w.offsetLeft}px`);
        w.style.backgroundImage = "";
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [name]);
  const tag = s.hero.tagline;
  const gold = s.hero.taglineGold;
  const at = tag.indexOf(gold);

  return (
    <section id="hero" data-s="hero" className="sec hero" aria-labelledby="nm" tabIndex={-1}>
      <div className="who">
        <h1 ref={nameRef} className={on(REVEAL.name, "name")} id="nm" aria-label={name}>
          {name.split(" ").map((word, j) => (
            <span key={j} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <p className={on(REVEAL.lines, "tag")}>
          {at < 0 ? tag : (
            <>
              {tag.slice(0, at)}
              <em>{gold}</em>
              {tag.slice(at + gold.length)}
            </>
          )}
        </p>
        <p className={on(REVEAL.lines, "sub")}>{s.hero.sub}</p>

        <div className="facts">
          <div className={on(REVEAL.stats, "stats")}>
            {STATS.map((st) => (
              <Stat key={st.key} value={st.value} decimals={st.decimals} label={s.hero.stats[st.key]} start={counting} />
            ))}
          </div>
          <p className={on(REVEAL.stats, "avail")}>
            <i aria-hidden="true" />
            {s.hero.available}
          </p>
        </div>
        <FactsLine className={on(REVEAL.stats, "facts-line")} start={counting} />

        <SanaHero visible={stage >= REVEAL.stats} />
      </div>
      <div className="scene-slot" aria-hidden="true" />
      <p className="sr-only">{s.hero.scene}</p>
      <div className={scene === "hero" && stage >= REVEAL.spark ? "hint" : "hint off"} aria-hidden="true">{touch ? s.hero.hintTouch : s.hero.hint}</div>
    </section>
  );
}
