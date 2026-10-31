import { useLang } from '../i18n/LanguageContext'
import { BriefcaseIcon, ChartIcon, CodeIcon, DatabaseIcon, ListCheckIcon, SparkIcon, ToolsIcon, UsersIcon, WorkflowIcon } from './Icons'
import SectionHeading from './SectionHeading'

// Same order as content[lang].skills.groups
const GROUP_ICONS = [ChartIcon, WorkflowIcon, DatabaseIcon, BriefcaseIcon, CodeIcon, ListCheckIcon, SparkIcon]

export default function Skills() {
  const { t } = useLang()
  const s = t.skills

  return (
    <section id="skills" className="scroll-mt-16 border-y border-line/60 bg-surface/40 py-24 lg:py-36">
      <div className="container-page">
        <SectionHeading Icon={ToolsIcon} index={2} label={s.label} title={s.heading} intro={s.intro} />

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {s.groups.map((g, i) => {
            const Icon = GROUP_ICONS[i]
            return (
            <div
              key={g.title}
              className="card p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2.5 font-display text-lg font-semibold text-accent-fg">
                  <Icon className="size-5 shrink-0 text-teal" />
                  {g.title}
                </h3>
                <span dir="ltr" className="font-mono text-xs text-subtle">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <ul className="mt-5 flex flex-wrap gap-2">
                {g.items.map((item) => (
                  <li key={item} className="chip">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )
          })}
        </div>

        <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-2 inline-flex items-center gap-1.5 text-sm text-teal">
              <UsersIcon className="size-4" />
              {s.softTitle}
            </span>
            {s.soft.map((item) => (
              <span key={item} className="chip">
                {item}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm text-accent-fg">
              <SparkIcon className="size-4" />
              {s.learningTitle}:
            </span>
            {s.learning.map((item) => (
              <span key={item} className="tag">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
