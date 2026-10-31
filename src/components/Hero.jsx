import { useLang } from '../i18n/LanguageContext'
import { ArrowIcon, GraduationCapIcon, RnMark } from './Icons'
import SocialLinks from './SocialLinks'

export default function Hero() {
  const { t } = useLang()
  const h = t.hero

  return (
    <section id="home" className="relative isolate flex min-h-[max(640px,92svh)] items-center overflow-hidden">
      <div aria-hidden="true" className="bg-dot-grid fade-mask pointer-events-none absolute inset-0 -z-10" />

      <div className="container-page pt-28 pb-24">
        <div className="max-w-3xl">
          {/* Identity card: name, major, university, availability */}
          <div className="card max-w-md overflow-hidden shadow-[0_16px_40px_-32px_var(--shadow-strong)]">
            <div className="flex items-center gap-4 p-5">
              <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-fg">
                <RnMark className="size-12" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold text-heading sm:text-2xl">{h.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-accent-fg">
                  <GraduationCapIcon className="size-4 shrink-0" />
                  {h.eyebrow}
                </p>
                <p className="mt-0.5 text-[13px] text-subtle">{h.university}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-line bg-surface-2/50 px-5 py-2.5 text-[13px] text-muted">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {h.status}
            </div>
          </div>

          <h1 className="mt-8">
            <span className="tracking-display leading-display block font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-semibold text-balance text-heading">
              {h.headline.map((part) => (
                <span key={part.text} className={part.accent ? 'text-teal' : ''}>
                  {part.text}{' '}
                </span>
              ))}
            </span>
          </h1>

          <p className="text-body mt-6 max-w-[520px] text-lg text-pretty text-muted">
            {h.intro}
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a href="#projects" className="btn btn-primary">
              {h.primary}
              <ArrowIcon />
            </a>
            <a href="#contact" className="btn btn-secondary">
              {h.secondary}
            </a>
          </div>

          <div className="mt-8 flex items-center gap-4">
            <span className="flex items-center gap-3 text-[13px] text-subtle">
              <span className="h-px w-6 bg-line" />
              {t.social.findMe}
            </span>
            <SocialLinks />
          </div>
        </div>
      </div>
    </section>
  )
}
