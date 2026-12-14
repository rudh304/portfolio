import { CONTACT, CV_HREF, LINKS, PROFILE } from "../data/profile";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";

export function Contact() {
  const { t } = useLang();
  return (
    <section id="contact" data-s="contact" className="sec sec-contact" aria-labelledby="contact-h">
      <div className="rv">
        <span className="k">contact.send()</span>
      </div>
      <h2 id="contact-h" className="rv">
        {t(UI.contactTitle)}
      </h2>
      <div className="links rv">
        <a href={LINKS.email}>
          {t(UI.email)} <span>{CONTACT.email}</span>
        </a>
        <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
          LinkedIn
        </a>
        <a href={LINKS.x} target="_blank" rel="noopener noreferrer">
          X <span>{CONTACT.x}</span>
        </a>
        <a href={CV_HREF} download>
          {t(UI.cv)} <span>PDF</span>
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="site-footer">
      <p>{t(UI.footerLine1)}</p>
      <p>
        {t(UI.footerLine2)}
        <em>{t(UI.footerLine2Gold)}</em>.
      </p>
      <small>{t(PROFILE.name)}</small>
    </footer>
  );
}
