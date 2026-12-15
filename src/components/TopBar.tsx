// Top bar, from design/prototype-v3.html: logo and name, «اسأل سَنا» (opens Sana's panel, src/components/
// SanaPanel.tsx; also Ctrl/⌘ K or "/"), section links (the current one turns gold), and the language button.
// Transparent at the top; after 40 px of scrolling it gets its own blurred background so headings pass under it,
// not through it.

import { useEffect, useState } from "react";
import { PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";
import { goToSection } from "../lib/page";
import { openSana, useSana } from "../lib/sana";
import { useScene } from "../lib/scene";
import { Logo } from "./Logo";
import { Spark } from "./Spark";

const isMac = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform);
export const NAV_IDS = ["gold", "data", "work", "skills", "certs", "contact"] as const;

export function TopBar() {
  const { s, t, toggleLang } = useLang();
  const { open } = useSana();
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
        <a href="#hero" className="brand" aria-label={t(PROFILE.name)}>
          <Logo size={24} bloom />
          <span aria-hidden="true">{t(PROFILE.name)}</span>
        </a>
        <ul className="links-nav">
          {NAV_IDS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={scene === id ? "on" : undefined}
                aria-current={scene === id ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goToSection(id);
                }}
              >
                {s.nav.links[id]}
              </a>
            </li>
          ))}
        </ul>
        <button type="button" className="ask-btn" onClick={(e) => openSana({}, e.currentTarget)} aria-expanded={open} aria-controls="sana-panel">
          <Spark size={14} />
          {s.query.open}
          <kbd aria-hidden="true">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <button type="button" className="lang-btn" onClick={toggleLang} aria-label={s.nav.langLabel}>
          {s.nav.lang}
        </button>
      </nav>
    </div>
  );
}
