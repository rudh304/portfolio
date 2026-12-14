// Phase 1 shell: wires tokens, language, theme, data and images. Sections get their real components in phase 2.

import { CERTIFICATES } from "./data/certificates";
import { CV_HREF, PROFILE } from "./data/profile";
import { BEYOND, COURSES, KINDS, WORKS } from "./data/projects";
import { SKILL_GROUPS, SKILL_ROWS, proofOf } from "./data/skills";
import { UI } from "./data/ui";
import { ICON_NAMES, Icon } from "./components/icons/Icon";
import { WorkImage } from "./components/WorkImage";
import { useLang } from "./lib/i18n";
import { useTheme } from "./lib/theme";

export default function App() {
  const { t, toggleLang } = useLang();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 py-3 backdrop-blur">
        <span className="font-semibold">{t(PROFILE.name)}</span>
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="rounded-md border border-line p-2" aria-label={t(theme === "dark" ? UI.themeToLight : UI.themeToDark)}>
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <button onClick={toggleLang} className="mono rounded-md border border-line px-3 py-1.5 text-sm" aria-label={t(UI.langSwitchLabel)}>
            {t(UI.langSwitch)}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-10">
        <section id="about">
          <h1 className="text-4xl font-bold">{t(PROFILE.name)}</h1>
          <p className="text-muted">{t(PROFILE.major)} · {t(PROFILE.university)} · <span className="num">{PROFILE.gpa}</span></p>
          <p className="mt-2 text-xl text-accent">{t(PROFILE.tagline)}</p>
          <a href={CV_HREF} className="mt-4 inline-flex items-center gap-2 rounded-md bg-gold px-4 py-2 font-medium text-ink">
            <Icon name="download" /> {t(UI.downloadCv)}
          </a>
          <div className="mt-6 flex flex-wrap gap-3 text-data">
            {ICON_NAMES.map((n) => (
              <span key={n} title={n} className="rounded-md border border-line p-2"><Icon name={n} size={24} /></span>
            ))}
          </div>
        </section>

        <section id="work">
          <h2 className="mb-4 text-2xl font-bold">{t(UI.sections.work)}</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {WORKS.map((w) => (
              <article key={w.id} className="overflow-hidden rounded-xl border border-line bg-surface" style={{ borderTop: `4px solid ${w.colors[1]}` }}>
                {w.media[0] && <WorkImage media={w.media[0]} colors={w.colors} />}
                <div className="p-4">
                  <p className="mono text-xs text-data">{t(KINDS[w.kind])}{w.course && ` · ${t(COURSES[w.course])}`}</p>
                  <h3 className="text-lg font-semibold">{t(w.name)}</h3>
                  <p className="text-sm text-muted">{t(w.summary)}</p>
                  <p className="mt-2 text-xs text-muted">{w.media.length} media · {w.metrics.length} metrics · {w.tools.join(", ")}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="skills">
          <h2 className="mb-4 text-2xl font-bold">{t(UI.sections.skills)}</h2>
          <table className="w-full text-sm">
            <tbody>
              {SKILL_ROWS.map((s) => (
                <tr key={s.name} className="border-b border-line">
                  <td className="py-1">{s.name}</td>
                  <td className="text-muted">{t(SKILL_GROUPS[s.group])}</td>
                  <td className="mono text-xs">{proofOf(s).join(", ") || t(UI.learning)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="outliers">
          <h2 className="text-2xl font-bold">{t(UI.sections.outliers)}</h2>
          <ul className="mt-2 list-disc ps-6">{BEYOND.map((b) => <li key={b.id}>{t(b.name)}</li>)}</ul>
        </section>

        <section id="certificates">
          <h2 className="text-2xl font-bold">{t(UI.sections.certificates)}</h2>
          <ul className="mt-2 list-disc ps-6">{CERTIFICATES.map((c) => <li key={c.id}>{t(c.title)} · {t(c.issuer)} · <span className="num">{c.date}</span></li>)}</ul>
        </section>

        <section id="contact">
          <h2 className="text-2xl font-bold">{t(UI.sections.contact)}</h2>
          <p className="text-muted">{t(PROFILE.coop)}</p>
        </section>
      </main>
    </>
  );
}
