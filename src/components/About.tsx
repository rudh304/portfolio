import { ABOUT, PROFILE } from "../data/profile";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { Section } from "./Section";

export function About() {
  const { t } = useLang();
  const facts = [
    { k: UI.facts.university, v: t(PROFILE.university) },
    { k: UI.facts.gpa, v: PROFILE.gpa, num: true },
    { k: UI.facts.graduation, v: PROFILE.graduation, num: true },
    { k: UI.facts.languages, v: t(PROFILE.languages) },
  ];

  return (
    <Section id="about" index="01" title={t(UI.sections.about)} lead={t(UI.aboutLead)}>
      <div className="grid gap-10 md:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4 text-lg leading-relaxed">
          {ABOUT.map((p) => (
            <p key={p.en}>{t(p)}</p>
          ))}
        </div>
        <dl className="self-start overflow-hidden rounded-xl border border-line bg-surface" data-inspect="profile">
          {facts.map((f) => (
            <div key={f.k.en} className="grid grid-cols-[8rem_1fr] gap-3 border-b border-line px-4 py-3 last:border-0">
              <dt className="mono text-xs leading-6 text-muted">{t(f.k)}</dt>
              <dd className={f.num ? "num text-start text-data" : ""}>{f.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
