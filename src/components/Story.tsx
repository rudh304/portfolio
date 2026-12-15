// «النقاط الذهبية» and «البيانات»: text sections over the particle scenes (src/components/ParticleField.tsx).
// Each carries a readable text alternative of what the canvas draws. On phones the drawing has its own place
// under the text (.scene-slot), so it never sits on the words.

import { useEffect, useRef, useState } from "react";
import { WORKS } from "../data/projects";
import { useLang } from "../lib/i18n";
import { useScene } from "../lib/scene";
import { FIELDS } from "./ParticleField";

export function GoldenPoints() {
  const { s } = useLang();
  return (
    <section id="gold" data-s="gold" className="sec sec-gold" aria-labelledby="gold-h" tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.gold.code}</span>
      </div>
      <h2 id="gold-h" className="rv">
        {s.gold.title}
      </h2>
      <p className="lead rv">
        {s.gold.leadPre}
        <em>{s.gold.leadGold}</em>
        {s.gold.leadPost}
      </p>
      <div className="scene-slot" aria-hidden="true" />
      <div className="sr-only">
        <p>{s.gold.scene}</p>
        <ul>
          {Object.values(s.gold.labels).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function DataSection() {
  const { s } = useLang();
  const scene = useScene();
  const [n, setN] = useState(0);
  const started = useRef(false);

  // The big number counts up the first time the section is on screen.
  useEffect(() => {
    if (scene !== "data" || started.current) return;
    started.current = true;
    const target = WORKS.length;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(target);
    let raf = 0;
    const t0 = performance.now();
    const f = (now: number) => {
      const p = Math.min(1, (now - t0) / 1800);
      setN(Math.round(target * (1 - Math.pow(1 - p, 4))));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    // Leaving mid-count: land on the final number.
    return () => {
      cancelAnimationFrame(raf);
      setN(target);
    };
  }, [scene]);

  return (
    <section id="data" data-s="data" className="sec sec-data" aria-label={s.nav.links.data} tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.data.code}</span>
      </div>
      <p className="big rv num" aria-label={String(WORKS.length)}>
        {n}
      </p>
      <p className="lead rv">{s.data.lead}</p>
      <p className="rv note">{s.data.note}</p>
      <div className="scene-slot" aria-hidden="true" />
      <div className="sr-only">
        <p>{s.data.scene}</p>
        <ul>
          {FIELDS.map((f) => (
            <li key={f.id}>
              {s.data.fields[f.id]}: {f.count}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
