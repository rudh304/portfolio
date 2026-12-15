// «المهارات» as orbits (design/prototype-v3.html): three dashed rings turning at different speeds around
// Raghd's name — analysis (gold), systems & security (rose), web & design (teal). Badges counter-rotate so they
// stay upright; hovering or touching stops the ring and colours the badge. Only skills from knowledge.ts
// (src/data/skills.ts checks it). The particle field draws matching rings behind (scene "skills").

import { useState, type CSSProperties } from "react";
import { RINGS } from "../data/skills";
import { useLang } from "../lib/i18n";

export function SkillsOrbit() {
  const { s } = useLang();
  const [held, setHeld] = useState<number | null>(null); // touch: the ring that was tapped stays still

  return (
    <section id="skills" data-s="skills" className="sec sec-skills" aria-labelledby="skills-h" tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.skills.code}</span>
      </div>
      <h2 id="skills-h" className="rv">{s.skills.title}</h2>
      <div className="legend rv" aria-hidden="true">
        {RINGS.map((r) => (
          <span key={r.group} style={{ "--hue": r.hue } as CSSProperties}>
            <i />
            {s.skills.legend[r.group]}
          </span>
        ))}
      </div>

      <div className="orb" id="orb" aria-hidden="true">
        <div className="core">{s.skills.core}</div>
        {RINGS.map((r, ri) => (
          <div
            key={r.group}
            className={held === ri ? "ring held" : "ring"}
            style={{ inset: `${(1 - r.r) * 50}%`, "--t": `${r.t}s` } as CSSProperties}
            onPointerDown={(e) => e.pointerType !== "mouse" && setHeld((h) => (h === ri ? null : ri))}
          >
            {r.chips.map((c, i) => {
              const a = (i / r.chips.length) * Math.PI * 2;
              return (
                <span
                  key={c.key}
                  className="chip"
                  style={{ "--hue": r.hue, "--t": `${r.t}s`, left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%` } as CSSProperties}
                >
                  {s.skills.chips[c.key]}
                </span>
              );
            })}
          </div>
        ))}
      </div>

      {/* The same skills, readable. */}
      <div className="sr-only">
        <p>{s.skills.scene}</p>
        {RINGS.map((r) => (
          <section key={r.group} aria-label={s.skills.legend[r.group]}>
            <h3>{s.skills.legend[r.group]}</h3>
            <ul>
              {r.chips.map((c) => (
                <li key={c.key}>{s.skills.chips[c.key]}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
