// The hero, from design/prototype-v3.html: the name word by word (never letter by letter, so connected Arabic
// letters stay whole), the two lines, Sana's box, the counters, the two buttons. Nothing moves before the
// welcome screen ends (body.ready, see index.css).

import { useEffect, useState } from "react";
import { PROJECTS } from "../agent/knowledge";
import { PROFILE } from "../data/profile";
import { WORKS } from "../data/projects";
import { fmt, useLang } from "../lib/i18n";
import { useReady, useScene } from "../lib/scene";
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
  const ready = useReady();
  const scene = useScene();
  const [counting, setCounting] = useState(false);
  const [touch] = useState(() => matchMedia("(hover: none)").matches);

  // Counters start 2.5 s after the page comes alive (with the stats fade-in).
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setCounting(true), reducedMotion() ? 0 : 2500);
    return () => clearTimeout(id);
  }, [ready]);

  const name = t(PROFILE.name);
  const tag = s.hero.tagline;
  const gold = s.hero.taglineGold;
  const at = tag.indexOf(gold);

  return (
    <section id="hero" data-s="hero" className="sec hero" aria-labelledby="nm" tabIndex={-1}>
      <div className="who">
        <h1 className="name" id="nm" aria-label={name}>
          {name.split(" ").map((word, j) => (
            <span key={j} aria-hidden="true" style={{ animationDelay: `${0.25 + j * 0.35}s` }}>
              {word}
            </span>
          ))}
        </h1>
        <p className="tag">
          {at < 0 ? tag : (
            <>
              {tag.slice(0, at)}
              <em>{gold}</em>
              {tag.slice(at + gold.length)}
            </>
          )}
        </p>
        <p className="sub">{s.hero.sub}</p>

        <SanaBox />

        <div className="stats">
          {STATS.map((st) => (
            <Stat key={st.key} value={st.value} decimals={st.decimals} label={s.hero.stats[st.key]} start={counting} />
          ))}
        </div>
        <p className="avail">
          <i aria-hidden="true" />
          {s.hero.available}
        </p>
        <div className="cta">
          <a className="btn p" href="#work">{s.hero.ctaWork}</a>
          <a className="btn" href="#contact">{s.hero.ctaContact}</a>
        </div>
      </div>
      <p className="sr-only">{s.hero.scene}</p>
      <div className={scene === "hero" ? "hint" : "hint off"} aria-hidden="true">{touch ? s.hero.hintTouch : s.hero.hint}</div>
    </section>
  );
}
