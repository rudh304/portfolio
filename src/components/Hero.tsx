// The hero, from design/prototype-v3.html: the name word by word (never letter by letter, so connected Arabic
// letters stay whole), the two lines, the counters with the co-op badge in one compact row, Sana's place
// (SanaHero.tsx), the two buttons. Each part appears in turn once the
// intro has gone (REVEAL in src/lib/scene.ts); the counters only start once they are shown.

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

        <SanaHero visible={stage >= REVEAL.stats} />

        <div className={on(REVEAL.stats, "cta")}>
          <a className="btn p" href="#work">{s.hero.ctaWork}</a>
          <a className="btn" href="#contact">{s.hero.ctaContact}</a>
        </div>
      </div>
      <div className="scene-slot" aria-hidden="true" />
      <p className="sr-only">{s.hero.scene}</p>
      <div className={scene === "hero" && stage >= REVEAL.spark ? "hint" : "hint off"} aria-hidden="true">{touch ? s.hero.hintTouch : s.hero.hint}</div>
    </section>
  );
}
