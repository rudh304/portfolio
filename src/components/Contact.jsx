import { useLang } from '../i18n/LanguageContext'
import { links } from '../i18n/content'
import { ArrowUpRightIcon, MailIcon } from './Icons'
import SectionHeading from './SectionHeading'
import { SOCIALS, externalProps } from './SocialLinks'

export default function Contact() {
  const { t } = useLang()
  const c = t.contact

  return (
    <section id="contact" className="scroll-mt-16 py-24 lg:py-36">
            <div className="container-page">
        <SectionHeading Icon={MailIcon} index={5} label={c.label} title={c.heading} intro={c.text} />

        <div className="mt-12 grid max-w-3xl gap-4 sm:grid-cols-2">
          {SOCIALS.map(({ key, Icon }) => (
            <div key={key} className="grid">
              <a
                href={links[key]}
                {...externalProps(links[key])}
                className="card group flex items-center gap-4 p-5 transition-colors duration-200 hover:border-accent/50"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-fg transition-colors group-hover:bg-accent group-hover:text-white">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-semibold text-accent-fg">{c.channels[key].label}</span>
                  <span dir="auto" className="block truncate text-sm text-muted">
                    {c.channels[key].hint}
                  </span>
                </span>
                <ArrowUpRightIcon className="size-5 shrink-0 text-subtle transition-colors duration-200 group-hover:text-fg rtl:-scale-x-100" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
