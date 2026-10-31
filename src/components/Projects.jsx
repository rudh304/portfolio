import { useLang } from '../i18n/LanguageContext'
import { projectList } from '../i18n/content'
import {
  ArrowUpRightIcon,
  BookIcon,
  CheckIcon,
  CodeIcon,
  FileIcon,
  FolderIcon,
  GiftIcon,
  HeadsetIcon,
  LightbulbIcon,
  ShieldIcon,
  TargetIcon,
} from './Icons'
import ProjectVisual from './ProjectVisual'
import SectionHeading from './SectionHeading'

const ACTION_ICONS = { live: ArrowUpRightIcon, code: CodeIcon, report: FileIcon, case: BookIcon, site: ArrowUpRightIcon }

const PROJECT_ICONS = { security: ShieldIcon, support: HeadsetIcon, loyalty: GiftIcon }

function ProjectCard({ project, index, featured, wide }) {
  const { t } = useLang()
  const p = t.projects
  const text = p.items[project.id]
  const TitleIcon = PROJECT_ICONS[project.visual]

  return (
    <article
      className={`card relative flex flex-col gap-6 p-4 sm:p-5 ${
        wide ? 'lg:grid lg:grid-cols-2 lg:items-start lg:gap-10' : ''
      }`}
    >
      <div className={wide ? 'lg:sticky lg:top-24' : ''}>
        <ProjectVisual project={project} alt={text.title} />
        {text.highlights && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {text.highlights.map((h) => (
              <li key={h} className="chip gap-1.5">
                <CheckIcon className="size-3.5 text-success" />
                {h}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pb-1 lg:px-2 lg:py-2">
        <div className="flex flex-wrap items-center gap-3">
          <span dir="ltr" className="font-mono text-xs text-subtle">
            {String(index + 1).padStart(2, '0')}
          </span>
          {featured && <span className="tag">{p.featured}</span>}
        </div>
        {text.meta && <p className="mt-3 text-xs text-subtle">{text.meta}</p>}
        <h3 className="mt-2 flex items-start gap-2.5 font-display text-2xl font-semibold text-accent-fg">
          <TitleIcon className="mt-1 size-6 shrink-0 text-teal" />
          {text.title}
        </h3>
        <p className="text-body mt-3 text-muted">{text.summary}</p>

        <dl className="mt-6 space-y-4 text-sm">
          <div>
            <dt className="flex items-center gap-1.5 text-teal">
              <TargetIcon className="size-4" />
              {p.labels.challenge}
            </dt>
            <dd className="text-body mt-0.5 text-fg/85">{text.challenge}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-teal">
              <LightbulbIcon className="size-4" />
              {p.labels.solution}
            </dt>
            <dd className="text-body mt-0.5 text-fg/85">{text.solution}</dd>
          </div>
          <div className="rounded-lg border border-success/25 bg-success/5 px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-success">
              <CheckIcon className="size-4" />
              {p.labels.result}
            </dt>
            <dd className="text-body mt-0.5 font-medium text-fg">{text.result}</dd>
          </div>
        </dl>

        <ul className="mt-6 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <li key={tag} className="tag">
              {tag}
            </li>
          ))}
        </ul>

        {project.links.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-7">
            {project.links.map((l, i) => {
              const Icon = ACTION_ICONS[l.type]
              return (
                <a
                  key={l.type}
                  href={l.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`btn ${i === 0 ? 'btn-primary' : 'btn-secondary btn-sm'}`}
                >
                  {Icon && <Icon className="size-4" />}
                  {p.actions[l.type]}
                </a>
              )
            })}
          </div>
        )}
      </div>
    </article>
  )
}

export default function Projects() {
  const { t } = useLang()
  const p = t.projects

  return (
    <section id="projects" className="scroll-mt-16 py-24 lg:py-36">
      <div className="container-page">
        <SectionHeading Icon={FolderIcon} index={3} label={p.label} title={p.heading} intro={p.intro} />

        <div className="mt-14 grid gap-5 lg:grid-cols-2">
          {projectList.map((project, i) => {
            // The first project, and a last one left alone in its row, span the full width
            const wide = i === 0 || (i === projectList.length - 1 && i % 2 === 1)
            return (
              <div
                key={project.id}
                className={`grid ${wide ? 'lg:col-span-2' : ''}`}
              >
                <ProjectCard project={project} index={i} featured={i === 0} wide={wide} />
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
