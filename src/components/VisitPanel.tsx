// «لوحة زيارتك»: a small collapsible dashboard pinned to a corner. Data lives on this device only (src/lib/visit.ts).

import { useEffect, useState } from "react";
import { CATEGORIES, SECTIONS, type Category } from "../agent/knowledge";
import { WORKS } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { fmtDuration, useVisit, type Visit } from "../lib/visit";
import { Icon } from "./icons/Icon";

const OPEN_KEY = "visit-panel-open";

export function VisitPanel() {
  const { t } = useLang();
  const v = useVisit();
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });

  // The report at the end shows the same numbers: step aside while it is on screen.
  const [reportVisible, setReportVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById("report-h")?.closest("section");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setReportVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(OPEN_KEY, open ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [open]);

  return (
    <aside
      aria-label={t(UI.visitTitle)}
      inert={reportVisible}
      className={`fixed start-2 bottom-[4.25rem] z-30 transition duration-300 md:start-4 xl:bottom-4 ${reportVisible ? "pointer-events-none translate-y-4 opacity-0" : ""}`}
    >
      {open ? (
        <div id="visit-panel" className="intro-in w-[min(18rem,calc(100vw-1rem))] rounded-xl border border-line bg-surface/95 p-4 shadow-2xl backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon name="spark" size={16} className="text-data" /> {t(UI.visitTitle)}
            </h2>
            <button onClick={() => setOpen(false)} aria-expanded="true" aria-controls="visit-panel" className="rounded p-1 text-muted hover:text-text">
              <Icon name="minus" size={16} />
              <span className="sr-only">{t(UI.visitCollapse)}</span>
            </button>
          </div>
          <VisitKpis v={v} />
          <div className="mt-3">
            <p className="mb-1 text-[11px] text-muted">{t(UI.pulse)}</p>
            <Sparkline values={v.pulse} className="h-8 w-full" />
          </div>
          <CategoryBars v={v} />
          <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-2 text-[11px] text-muted">
            <Icon name="shield" size={13} className="text-data" /> {t(UI.localOnly)}
          </p>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-expanded="false"
          className="flex items-center gap-2 rounded-full border border-line bg-surface/95 py-1.5 ps-3 pe-2 text-xs shadow-lg backdrop-blur-md transition hover:border-data"
          title={t(UI.visitExpand)}
        >
          <Icon name="spark" size={14} className="text-data" />
          <span className="font-medium">{t(UI.visitTitle)}</span>
          <Sparkline values={v.pulse} className="h-4 w-12" />
          <span className="num text-muted">
            {v.seen.length}/{SECTIONS.length}
          </span>
        </button>
      )}
    </aside>
  );
}

export function VisitKpis({ v, large = false }: { v: Visit; large?: boolean }) {
  const { t } = useLang();
  const kpis = [
    { label: UI.kpiSections, value: `${v.seen.length}/${SECTIONS.length}` },
    { label: UI.kpiTime, value: fmtDuration(v.totalMs) },
    { label: UI.kpiOpened, value: `${v.opened.length}/${WORKS.length}` },
    { label: UI.kpiQuestions, value: String(v.questions) },
  ];
  return (
    <dl className={`grid gap-px overflow-hidden rounded-lg border border-line bg-line ${large ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2"}`}>
      {kpis.map((k) => (
        <div key={k.label.en} className={`flex flex-col-reverse justify-end bg-bg ${large ? "p-4" : "p-2.5"}`}>
          <dt className={`text-muted ${large ? "text-sm" : "text-[11px]"}`}>{t(k.label)}</dt>
          <dd className={`num text-start font-semibold text-data ${large ? "text-3xl" : "text-lg"}`}>{k.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CategoryBars({ v }: { v: Visit }) {
  const { t } = useLang();
  const rows = (Object.entries(v.catMs) as [Category, number][]).filter(([, ms]) => ms >= 1000).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = rows[0]?.[1] ?? 1;
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-[11px] text-muted">{t(UI.timeByCategory)}</p>
      {rows.length === 0 ? (
        <p className="text-[11px] text-muted italic">{t(UI.noCategoryYet)}</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map(([c, ms]) => (
            <li key={c} className="grid grid-cols-[1fr_auto] items-center gap-x-2 text-[11px]">
              <span className="truncate">{t(CATEGORIES[c].name)}</span>
              <span className="num text-muted">{fmtDuration(ms)}</span>
              <span className="col-span-2 h-1 rounded-full bg-line">
                <span className="block h-full rounded-full bg-gold" style={{ width: `${(ms / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Sparkline({ values, className = "" }: { values: number[]; className?: string }) {
  const W = 100;
  const H = 24;
  const pts = values.length > 1 ? values : [0, ...values, 0].slice(-2);
  const max = Math.max(1, ...pts);
  const step = W / (pts.length - 1);
  const xy = pts.map((y, i) => [i * step, H - 2 - (y / max) * (H - 4)] as const);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = xy[xy.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      <polygon points={`0,${H} ${line} ${W},${H}`} fill="var(--data)" opacity="0.15" />
      <polyline points={line} fill="none" stroke="var(--data)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="1.8" fill="var(--gold)" />
    </svg>
  );
}
