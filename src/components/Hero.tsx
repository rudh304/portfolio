// The hero, from design/prototype-v3.html: the name word by word (never letter by letter, so connected Arabic
// letters stay whole), the two lines, Sana's box, the counters, the two buttons. Each part appears when the intro
// types its line (useStage, src/components/Intro.tsx); the counters only start once theirs is typed.

import { useEffect, useState } from "react";
import { PROJECTS } from "../agent/knowledge";
import { PROFILE } from "../data/profile";
import { WORKS } from "../data/projects";
import { fmt, useLang } from "../lib/i18n";
import { useScene, useStage } from "../lib/scene";
import { FIELDS } from "./ParticleField";
import { SanaBox } from "./SanaBox";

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
  const counting = stage >= 6;

  const name = t(PROFILE.name);
  const tag = s.hero.tagline;
  const gold = s.hero.taglineGold;
  const at = tag.indexOf(gold);

  return (
    <section id="hero" data-s="hero" className="sec hero" aria-labelledby="nm" tabIndex={-1}>
      <div className="who">
        <h1 className={on(1, "name")} id="nm" aria-label={name}>
          {name.split(" ").map((word, j) => (
            <span key={j} aria-hidden="true">
              {word}
            </span>
          ))}
        </h1>
        <p className={on(2, "tag")}>
          {at < 0 ? tag : (
            <>
              {tag.slice(0, at)}
              <em>{gold}</em>
              {tag.slice(at + gold.length)}
            </>
          )}
        </p>
        <p className={on(3, "sub")}>{s.hero.sub}</p>

        <SanaBox visible={stage >= 5} />

        <div className={on(6, "stats")}>
          {STATS.map((st) => (
            <Stat key={st.key} value={st.value} decimals={st.decimals} label={s.hero.stats[st.key]} start={counting} />
          ))}
        </div>
        <p className={on(6, "avail")}>
          <i aria-hidden="true" />
          {s.hero.available}
        </p>
        <div className={on(6, "cta")}>
          <a className="btn p" href="#work">{s.hero.ctaWork}</a>
          <a className="btn" href="#contact">{s.hero.ctaContact}</a>
        </div>
      </div>
      <p className="sr-only">{s.hero.scene}</p>
      <div className={scene === "hero" && stage >= 6 ? "hint" : "hint off"} aria-hidden="true">{touch ? s.hero.hintTouch : s.hero.hint}</div>
    </section>
  );
}
