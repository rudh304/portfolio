// The contact section: its title, the co-op line, and the links as a block of code in the intro's style (IBM Plex Mono,
// LTR, aligned with the section's text): a comment «// لنصنع شيئًا معًا» that writes to her, then contact.email(…),
// contact.linkedin(…), contact.x(…) and download(…). Each line is a whole link (44 px high at least); the email has a
// small «نسخ» after it. On hover or focus a line brightens over a faint ink glow and «← افتح» («← تنزيل») slides in
// after it in gold while the others dim; on touch screens a small «←» always ends each line. The first time the
// block comes into view it types itself (3 characters every 16 ms, teal caret), then stays; with reduced motion it
// is there at once.

import { Fragment, useEffect, useRef, useState } from "react";
import { copyText } from "../agent/tools";
import { CONTACT, CV_HREF, LINKS, PROFILE } from "../data/profile";
import { useLang } from "../lib/i18n";

type Part = { t: string; c?: "fn" | "st" | "cm" };
type Line = { key: string; parts: Part[]; href: string; aria: string; act: string; out?: boolean; file?: string; copy?: boolean };

const STEP = 3;
const TICK = 16;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const call = (obj: string, fn: string, arg: string): Part[] => [{ t: `${obj}.` }, { t: fn, c: "fn" }, { t: "(​" }, { t: `"${arg}"`, c: "st" }, { t: ");" }];

/** A line's parts typed up to `n` characters; the rest keeps its place, unseen (no jump as it types). */
function Typed({ parts, n, caret }: { parts: Part[]; n: number; caret: boolean }) {
  let left = n;
  return (
    <>
      {parts.map((p, i) => {
        const shown = p.t.slice(0, Math.max(0, left));
        const rest = p.t.slice(shown.length);
        left -= p.t.length;
        const cls = p.c ? `cc-${p.c}` : undefined;
        return (
          <Fragment key={i}>
            {shown && <span className={cls}>{shown}</span>}
            {caret && left < 0 && left + p.t.length >= 0 && <i className="cc-caret" />}
            {rest && <span className={cls ? `${cls} cc-rest` : "cc-rest"}>{rest}</span>}
          </Fragment>
        );
      })}
      {caret && left === 0 && <i className="cc-caret" />}
    </>
  );
}

function ContactCode() {
  const { s, lang } = useLang();
  const c = s.contact;
  const lines: Line[] = [
    { key: "cta", parts: [{ t: `// ${c.cta}`, c: "cm" }], href: LINKS.email, aria: c.aria.cta, act: c.open },
    { key: "email", parts: call("contact", "email", CONTACT.email), href: LINKS.email, aria: c.aria.email, act: c.open, copy: true },
    { key: "linkedin", parts: call("contact", "linkedin", "raghd-n-almrshdi"), href: LINKS.linkedin, aria: c.aria.linkedin, act: c.open, out: true },
    { key: "x", parts: call("contact", "x", CONTACT.x), href: LINKS.x, aria: c.aria.x, act: c.open, out: true },
    {
      key: "cv",
      parts: [{ t: "download" }, { t: "(" }, { t: `"${c.cvFile}"`, c: "st" }, { t: ");" }],
      href: CV_HREF,
      aria: c.aria.cv,
      act: c.download,
      file: "Raghd_Almrshdi_CV.pdf",
    },
  ];
  const lengths = lines.map((l) => l.parts.reduce((a, p) => a + p.t.length, 0));
  const total = lengths.reduce((a, b) => a + b, 0);

  // Typed once, the first time the block comes into view.
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(() => (reducedMotion() ? Infinity : 0));
  const typing = n < total;
  useEffect(() => {
    const el = ref.current;
    if (!el || n >= total) return;
    let t: ReturnType<typeof setInterval>;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        t = setInterval(() => setN((x) => (x + STEP >= total ? Infinity : x + STEP)), TICK);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () =>
    void copyText(CONTACT.email).then((ok) => {
      setCopied(ok ? c.copied : c.copyFailed);
      setTimeout(() => setCopied(null), 2000);
    });

  let before = 0;
  return (
    <div ref={ref} className={typing ? "cc typing" : "cc"} dir="ltr" lang="en">
      {lines.map((l, i) => {
        const start = before;
        before += lengths[i];
        const k = Math.max(0, Math.min(lengths[i], n - start));
        const caret = typing && n >= start && n < start + lengths[i] + (i === lines.length - 1 ? 1 : 0);
        return (
          <div key={l.key} className="cc-row">
            <a
              className="cc-line"
              href={l.href}
              aria-label={l.aria}
              {...(l.out ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...(l.file ? { download: l.file } : {})}
            >
              <code aria-hidden="true">
                <Typed parts={l.parts} n={k} caret={caret} />
                <span className="cc-act" lang={lang}>
                  {"← "}
                  <span className="cc-act-word">{l.act}</span>
                </span>
              </code>
            </a>
            {l.copy && (
              <button type="button" className="cc-copy" onClick={copy} aria-label={c.aria.copy} lang={lang}>
                {copied ?? c.copy}
              </button>
            )}
            {l.copy && copied && (
              <span className="sr-only" role="status">
                {copied}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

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
      <div className="rv contact-code">
        <ContactCode />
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
