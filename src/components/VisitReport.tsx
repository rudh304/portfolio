// «تقرير زيارتك»: near the end of the page, a summary of the visit with one recommendation, the CV, and contact.

import { CATEGORIES } from "../agent/knowledge";
import { CV_HREF } from "../data/profile";
import { KINDS } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { buildReport } from "../lib/report";
import { useVisit } from "../lib/visit";
import { Icon } from "./icons/Icon";
import { Sparkline, VisitKpis } from "./VisitPanel";

export function VisitReport() {
  const { t, lang } = useLang();
  const { openWork, scrollTo } = usePage();
  const v = useVisit();
  const { topCategory, recommend, allOpened } = buildReport(v);

  return (
    <section aria-labelledby="report-h" className="py-12 md:py-16" data-inspect="section:report">
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 md:p-10">
        <div className="pointer-events-none absolute -end-24 -top-24 size-72 rounded-full bg-data/10 blur-3xl" aria-hidden="true" />
        <p className="mono mb-2 text-xs text-data" dir="ltr">
          report.generate(<span className="text-gold">visit</span>)
        </p>
        <h2 id="report-h" className="text-2xl font-bold md:text-3xl">
          {t(UI.reportTitle)}
        </h2>

        <p className="mt-4 max-w-3xl text-lg leading-relaxed md:text-xl" aria-live="polite">
          {topCategory ? (
            <>
              {t(UI.reportTop)} <strong className="text-accent">{t(CATEGORIES[topCategory].name)}</strong>
              {allOpened ? <> {t(UI.reportAll)}</> : <>{lang === "ar" ? "، " : ", "}{t(UI.reportRecommend)} </>}
            </>
          ) : (
            <>{t(UI.reportStart)} </>
          )}
          {recommend && <strong className="text-data">{t(recommend.name)}</strong>}
          {recommend && "."}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-[1fr_14rem] md:items-end">
          <VisitKpis v={v} large />
          <div>
            <p className="mb-1 text-xs text-muted">{t(UI.pulse)}</p>
            <Sparkline values={v.pulse} className="h-14 w-full" />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {recommend && (
            <button
              onClick={() => openWork(recommend.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-data/50 bg-data/10 px-4 py-2.5 font-medium text-data transition hover:bg-data/20"
            >
              <Icon name="zoom" size={18} /> {t(UI.reportOpen)}: {t(recommend.name)}
              <span className="text-xs text-muted">· {t(KINDS[recommend.kind])}</span>
            </button>
          )}
          <a href={CV_HREF} download className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 font-semibold text-ink transition hover:brightness-110">
            <Icon name="download" size={18} /> {t(UI.downloadCv)}
          </a>
          <button
            onClick={() => scrollTo("contact")}
            className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2.5 font-medium transition hover:border-data hover:text-data"
          >
            <Icon name="mail" size={18} /> {t(UI.contactMe)}
          </button>
        </div>

        <p className="mt-5 flex items-center gap-1.5 text-xs text-muted">
          <Icon name="shield" size={14} className="text-data" /> {t(UI.localOnly)}
        </p>
      </div>
    </section>
  );
}
