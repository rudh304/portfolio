// The custom candidate brief Sana prepares (buildBrief in src/agent/tools.ts): one A4 page in a full-screen
// <dialog>, in the site's identity (ink on screen, white when printed), in the site's current language. Under it,
// as text links: «حمّل PDF» (the browser's print, one A4 page by @media print in index.css), «انسخ رابط الملف»
// (a fixed link per role, raghdalmrshdi.com/#brief-<role>, that opens this brief at once, with no intro) and
// «اطلب مقابلة». It also opens the site's deep links: #brief-<role> and #work-<id> (a work's viewer). When a task
// ends with the brief open, Sana's line of light crosses it (.flash in index.css).

import { useEffect, useRef, useState } from "react";
import { briefFromSlug, buildBrief, copyText } from "../agent/tools";
import { workById } from "../data/projects";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { closeBrief, openBrief, useBrief } from "../lib/sana";
import { startInterview } from "../lib/tasks";
import { Logo } from "./Logo";

export function BriefDialog() {
  const { s, lang } = useLang();
  const { openWork } = usePage();
  const ctx = useBrief();
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState("");

  // Deep links, on arrival and when the hash changes.
  useEffect(() => {
    const go = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h.startsWith("brief-")) {
        const c = briefFromSlug(h.slice(6));
        if (c) openBrief(c);
      } else if (h.startsWith("work-") && workById(h.slice(5))) openWork(h.slice(5));
    };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, [openWork]);

  // A task done (Sana's big flash): a line of light crosses the brief she has just opened.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const page = ref.current?.open && ref.current.querySelector(".brief-page");
      if ((e as CustomEvent).detail !== "big" || !page) return;
      page.classList.remove("flash");
      void page.getBoundingClientRect();
      page.classList.add("flash");
      clearTimeout(t);
      t = setTimeout(() => page.classList.remove("flash"), 1400);
    };
    addEventListener("sana-flash", on);
    return () => {
      removeEventListener("sana-flash", on);
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    setStatus("");
    if (ctx && !d.open) d.showModal();
    if (!ctx && d.open) d.close();
  }, [ctx]);

  const onClose = () => {
    closeBrief();
    if (location.hash.startsWith("#brief-")) history.replaceState(null, "", location.pathname + location.search);
  };

  const b = ctx ? buildBrief(ctx, lang) : null;
  const link = b ? `${location.origin}/#brief-${b.slug}` : "";
  const t = s.brief;

  return (
    <dialog ref={ref} className="brief-dialog" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-labelledby="bp-name">
      {b && ctx && (
        <div className="brief-wrap">
          <button type="button" className="brief-x tl" onClick={() => ref.current?.close()} aria-label={t.close} autoFocus>
            ✕
          </button>
          <article className="brief-page" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
            <header className="bp-head">
              <Logo size={40} />
              <div>
                <h2 id="bp-name">{b.name}</h2>
                <p className="bp-title">{b.title}</p>
              </div>
              <p className="bp-date num">{b.date}</p>
            </header>

            <section>
              <h3>{t.availability}</h3>
              <p>{b.availability}</p>
            </section>
            <section>
              <h3>{ctx.role ? t.why : t.whySummary}</h3>
              <ul>
                {b.why.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3>{ctx.role || ctx.skills ? t.skills : t.skillsSummary}</h3>
              <p className="bp-skills">{b.skills.join(" · ")}</p>
            </section>
            <section>
              <h3>{ctx.role ? t.works : t.worksSummary}</h3>
              <ol className="bp-works">
                {b.works.map((w) => (
                  <li key={w.id}>
                    <b>{w.name}</b> {w.line}{" "}
                    <a href={w.url} target="_blank" rel="noopener noreferrer" dir="ltr">
                      {w.url.replace(/^https?:\/\//, "")}
                    </a>
                  </li>
                ))}
              </ol>
            </section>
            {b.finding && (
              <section>
                <h3>{t.finding}</h3>
                <p>{b.finding}</p>
              </section>
            )}
            <section>
              <h3>{t.certs}</h3>
              <ul>
                {b.certificates.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
            <section>
              <h3>{t.contact}</h3>
              <p className="bp-contact" dir="ltr">
                <a href={`mailto:${b.contact.email}`}>{b.contact.email}</a>
                <span aria-hidden="true"> · </span>
                <a href={b.contact.linkedin} target="_blank" rel="noopener noreferrer">
                  {b.contact.linkedin.replace(/^https?:\/\/(www\.)?/, "")}
                </a>
                <span aria-hidden="true"> · </span>
                <a href={b.contact.site}>{b.contact.site.replace(/^https?:\/\//, "")}</a>
              </p>
            </section>
            <footer className="bp-foot">{b.footer}</footer>
          </article>

          <p className="brief-actions">
            <button type="button" className="tl gold" onClick={() => print()}>
              {t.pdf}
            </button>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              className="tl"
              onClick={() => void copyText(link).then((ok) => setStatus(ok ? `✓ ${t.copied}` : `${t.copyFailed} ${link}`))}
            >
              {t.copyLink}
            </button>
            <span aria-hidden="true"> · </span>
            <button
              type="button"
              className="tl"
              onClick={() => {
                ref.current?.close();
                startInterview(ctx.role, lang, true);
              }}
            >
              {t.interview}
            </button>
          </p>
          {status && (
            <p className="brief-status" role="status">
              {status}
            </p>
          )}
        </div>
      )}
    </dialog>
  );
}
