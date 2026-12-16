// Top bar, from design/prototype-v3.html: logo and name, section links (the current one turns gold), and the language button.
// Transparent at the top; after 40 px of scrolling it gets its own blurred background so headings pass under it,
// not through it. Computers: under it, a thin teal progress line (2 px) shows where the page is among the sections,
// with the same seven dots as the phones' strip, small (--nav-p, written by src/lib/scene.ts).

import { useEffect, useState } from "react";
import { PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";
import { goToSection, SECTION_IDS } from "../lib/page";
import { useScene } from "../lib/scene";
import { Logo } from "./Logo";

export const NAV_IDS = ["gold", "data", "work", "skills", "certs", "contact"] as const;

export function TopBar() {
  const { s, t, toggleLang } = useLang();
  const scene = useScene();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={scrolled ? "topbar scrolled" : "topbar"}>
      <nav aria-label={s.nav.primary}>
        <a
          href="#hero"
          className="brand"
          aria-label={t(PROFILE.name)}
          aria-current={scene === "hero" ? "true" : undefined}
          onClick={(e) => {
            e.preventDefault();
            goToSection("hero", { push: true });
          }}
        >
          <Logo size={24} bloom />
          <span aria-hidden="true">{t(PROFILE.name)}</span>
        </a>
        <ul className="links-nav">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={scene === id ? "on" : undefined}
                aria-current={scene === id ? "true" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goToSection(id, { push: true });
                }}
              >
                {s.nav.links[id]}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="lang-btn" onClick={toggleLang} aria-label={s.nav.langLabel}>
          {s.nav.lang}
        </button>
      </nav>
      <div className="tb-progress" aria-hidden="true">
        <span className="tb-fill" />
        {SECTION_IDS.map((id, i) => (
          <i key={id} className={scene === id ? "on" : undefined} style={{ insetInlineStart: `${(i / (SECTION_IDS.length - 1)) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}
