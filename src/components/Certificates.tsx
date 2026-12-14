import { CERTIFICATES } from "../data/certificates";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { Icon } from "./icons/Icon";
import { Section } from "./Section";

export function Certificates() {
  const { t } = useLang();
  return (
    <Section id="certificates" index="05" title={t(UI.sections.certificates)}>
      <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {CERTIFICATES.map((c) => (
          <li key={c.id} className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-1 p-4 md:grid-cols-[6rem_auto_1fr_auto] md:items-center" data-inspect={`certificate:${c.id}`}>
            <span className="num text-sm text-data md:order-none">{c.date}</span>
            <Icon name="badge" size={22} className="hidden text-accent md:block" />
            <div className="col-span-2 md:col-span-1">
              <p className="font-medium">{t(c.title)}</p>
              <p className="text-sm text-muted">
                {t(c.issuer)}
                {c.detail && <> · {t(c.detail)}</>}
              </p>
            </div>
            {c.file ? (
              <div className="col-span-2 mt-2 flex flex-col items-start gap-2 md:col-span-1 md:mt-0 md:items-end">
                {c.preview && (
                  <a
                    href={c.file}
                    target="_blank"
                    rel="noopener"
                    className="block w-full max-w-xs overflow-hidden rounded-md border border-line bg-white transition hover:border-data md:w-44"
                  >
                    <img
                      src={`${c.preview.src}-960.webp`}
                      srcSet={`${c.preview.src}-960.webp 960w, ${c.preview.src}-1920.webp 1920w`}
                      sizes="(min-width: 768px) 176px, 320px"
                      width={c.preview.w}
                      height={c.preview.h}
                      alt={t(c.preview.alt)}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full"
                    />
                  </a>
                )}
                <a
                  href={c.file}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs transition hover:border-data hover:text-data"
                >
                  <Icon name="external" size={14} className="rtl:-scale-x-100" /> {t(UI.viewCertificate)}
                </a>
              </div>
            ) : (
              <span className="hidden md:block" />
            )}
          </li>
        ))}
      </ol>
    </Section>
  );
}
