// The hero, from design/prototype-v3.html: the name word by word (never letter by letter, so connected Arabic
// letters stay whole), the two lines, and Sana's place (SanaHero.tsx). No counters, no buttons: the GPA and the
// co-op line live in Sana's answers, the brief and the contact section; «لنصنع شيئًا معًا» is in the contact section.
// Each part appears in turn once the intro has gone (REVEAL in src/lib/scene.ts).

import { useLayoutEffect, useRef, useState } from "react";
import { PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";
import { REVEAL, useScene, useStage } from "../lib/scene";
import { SanaHero } from "./SanaHero";

export function Hero() {
  const { s, t } = useLang();
  const stage = useStage();
  const scene = useScene();
  const [touch] = useState(() => matchMedia("(hover: none)").matches);
  const on = (n: number, cls: string) => (stage >= n ? `${cls} on` : cls);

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

        <SanaHero visible={stage >= REVEAL.stats} />
      </div>
      <div className="scene-slot" aria-hidden="true" />
      <p className="sr-only">{s.hero.scene}</p>
      <div className={scene === "hero" && stage >= REVEAL.spark ? "hint" : "hint off"} aria-hidden="true">{touch ? s.hero.hintTouch : s.hero.hint}</div>
    </section>
  );
}
