import { CONTACT, CV_HREF, LINKS, PROFILE } from "../data/profile";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { Icon, type IconName } from "./icons/Icon";
import { Logo } from "./Logo";
import { Section } from "./Section";

export function Contact() {
  const { t } = useLang();
  const channels: { href: string; icon: IconName; label: string; value: string; external?: boolean }[] = [
    { href: LINKS.email, icon: "mail", label: t(UI.email), value: CONTACT.email },
    { href: LINKS.linkedin, icon: "linkedin", label: "LinkedIn", value: "raghd-n-almrshdi", external: true },
    { href: LINKS.x, icon: "x", label: "X", value: CONTACT.x, external: true },
  ];

  return (
    <Section id="contact" index="06" title={t(UI.sections.contact)}>
      <div className="rounded-2xl border border-line bg-surface p-6 md:p-10">
        <p className="max-w-2xl text-2xl leading-snug font-semibold md:text-3xl">{t(UI.contactTitle)}</p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-data/40 bg-data/10 px-3 py-1 text-sm">
          <span className="size-2 rounded-full bg-teal" aria-hidden="true" />
          {t(UI.coop)}
        </p>

        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
          {channels.map((c) => (
            <li key={c.label}>
              <a
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex items-center gap-3 rounded-xl border border-line bg-bg p-4 transition hover:border-data"
              >
                <Icon name={c.icon} size={22} className="shrink-0 text-data" />
                <span className="min-w-0">
                  <span className="block text-xs text-muted">{c.label}</span>
                  <span className="mono block truncate text-sm" dir="ltr">{c.value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <a
          href={CV_HREF}
          download
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 font-semibold text-ink transition hover:brightness-110"
        >
          <Icon name="download" /> {t(UI.downloadCv)}
        </a>
      </div>

      <footer className="mt-16 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted md:flex-row md:justify-between">
        <span className="inline-flex items-center gap-2">
          <Logo size={18} />
          <span>
            © <span className="num">2026</span> {t(PROFILE.name)}
          </span>
        </span>
        <span>{t(UI.builtWith)}</span>
      </footer>
    </Section>
  );
}
