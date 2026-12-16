import { CONTACT, CV_HREF, LINKS, PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";

export function Contact() {
  const { s } = useLang();
  return (
    <section id="contact" data-s="contact" className="sec sec-contact" aria-labelledby="contact-h" tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.contact.code}</span>
      </div>
      <h2 id="contact-h" className="rv">
        {s.contact.title}
      </h2>
      <p className="coop rv">{s.contact.coop}</p>
      <p className="contact-cta rv">
        <a className="btn p" href={LINKS.email}>
          {s.contact.cta}
        </a>
      </p>
      <div className="links rv">
        <a href={LINKS.email}>
          {s.contact.email} <span>{CONTACT.email}</span>
        </a>
        <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
        <a href={LINKS.x} target="_blank" rel="noopener noreferrer">
          X <span>{CONTACT.x}</span>
        </a>
        <a href={CV_HREF} download>
          {s.contact.cv} <span>PDF</span>
        </a>
      </div>
      <div className="scene-slot" aria-hidden="true" />
    </section>
  );
}

/** Her line in her own voice (the end in gold), then her name beside the rose, as in the top bar. */
export function Footer() {
  const { s, t } = useLang();
  return (
    <footer className="site-footer">
      <p>
        {s.footer.line}
        <em>{s.footer.lineGold}</em>.
      </p>
      <p className="sf-name">
        <img src="/brand/logo-rose-on-dark.svg" alt="" width={16} height={16} />
        <small>{t(PROFILE.name)}</small>
      </p>
    </footer>
  );
}
