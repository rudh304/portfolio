// Phones (< 760 px, where the top links are hidden): a bottom strip of the sections as small columns, the
// current one filled in teal. No floating button over the content.

import { WORKS } from "../data/projects";
import { CREDENTIALS } from "../data/certificates";
import { RINGS } from "../data/skills";
import { useLang } from "../lib/i18n";
import { goToSection } from "../lib/page";
import { useScene } from "../lib/scene";
import { FIELDS } from "./ParticleField";
import { NAV_IDS } from "./TopBar";

// Column height = how much each section holds.
const COUNT: Record<(typeof NAV_IDS)[number], number> = {
  gold: 5,
  data: FIELDS.length,
  work: WORKS.length,
  skills: RINGS.reduce((n, r) => n + r.chips.length, 0),
  certs: CREDENTIALS.length,
  contact: 4,
};
const MAX = Math.max(...Object.values(COUNT));

export function BottomNav() {
  const { s } = useLang();
  const scene = useScene();
  return (
    <nav className="bottom-nav" aria-label={s.nav.sectionMap}>
      <ol>
        {NAV_IDS.map((id) => {
          const on = scene === id;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={on ? "location" : undefined}
                aria-label={s.nav.links[id]}
                className={on ? "on" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goToSection(id);
                }}
              >
                <span className="col" style={{ height: 6 + (COUNT[id] / MAX) * 20 }} aria-hidden="true" />
                <span className="lbl" aria-hidden="true">{s.nav.short[id as keyof typeof s.nav.short] ?? s.nav.links[id]}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
