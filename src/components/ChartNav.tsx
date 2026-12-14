// The section map as a bar chart: one bar per section, its length = how many items it holds,
// the current one fills in teal as you read. Side rail on desktop, bottom strip on mobile.

import { SECTIONS } from "../agent/knowledge";
import { CERTIFICATES } from "../data/certificates";
import { INTRO_STATS } from "../data/profile";
import { BEYOND, WORKS } from "../data/projects";
import { SKILL_ROWS } from "../data/skills";
import { UI } from "../data/ui";
import { useActiveSection } from "../lib/activeSection";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { setPanelOpen, usePanelOpen } from "../lib/visit";
import { Icon } from "./icons/Icon";

const COUNTS: Record<string, number> = {
  about: INTRO_STATS.length,
  work: WORKS.length,
  skills: SKILL_ROWS.length,
  outliers: BEYOND.length,
  certificates: CERTIFICATES.length,
  contact: 3, // email, LinkedIn, X
};
const MAX = Math.max(...Object.values(COUNTS));

export function ChartNav() {
  const { t } = useLang();
  const { scrollTo } = usePage();
  const { id: active, progress } = useActiveSection();
  const panelOpen = usePanelOpen();

  return (
    <nav aria-label={t(UI.sectionMap)} className="chart-nav">
      {/* Desktop: vertical rail of horizontal bars at the inline end */}
      <ol className="fixed end-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2.5 xl:flex">
        {SECTIONS.map((s, i) => {
          const on = s.id === active;
          const len = 10 + (COUNTS[s.id] / MAX) * 34;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={(e) => (e.preventDefault(), scrollTo(s.id))}
                aria-current={on ? "location" : undefined}
                className="group relative flex items-center justify-end gap-1.5 rounded py-0.5"
              >
                <span className="pointer-events-none absolute end-full me-2 rounded bg-surface-2 px-2 py-0.5 text-xs whitespace-nowrap opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t(s.name)} <span className="num text-muted">{COUNTS[s.id]}</span>
                </span>
                <span className="mono w-4 text-end text-[10px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="relative block h-2 overflow-hidden rounded-full bg-line-strong/60" style={{ width: len }}>
                  <span
                    className={`absolute inset-y-0 start-0 rounded-full transition-[width,background-color] duration-300 ${on ? "bg-data" : "bg-transparent"}`}
                    style={{ width: on ? `${Math.max(12, progress * 100)}%` : 0 }}
                  />
                </span>
                <span className="sr-only">
                  {t(s.name)}, {COUNTS[s.id]} {t(UI.items)}
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      {/* Mobile: bottom strip of vertical columns */}
      <ol className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-end justify-around gap-1 border-t border-line bg-bg/90 px-2 pb-1.5 backdrop-blur-md xl:hidden">
        {SECTIONS.map((s) => {
          const on = s.id === active;
          const h = 6 + (COUNTS[s.id] / MAX) * 20;
          return (
            <li key={s.id} className="min-w-0 flex-1">
              <a
                href={`#${s.id}`}
                onClick={(e) => (e.preventDefault(), scrollTo(s.id))}
                aria-current={on ? "location" : undefined}
                className="flex w-full flex-col items-center gap-1"
              >
                <span className="relative block w-3 overflow-hidden rounded-t-sm bg-line-strong/60" style={{ height: h }}>
                  <span
                    className={`absolute inset-x-0 bottom-0 transition-[height] duration-300 ${on ? "bg-data" : ""}`}
                    style={{ height: on ? `${Math.max(15, progress * 100)}%` : 0 }}
                  />
                </span>
                <span className={`w-full truncate text-center text-[10px] leading-tight ${on ? "text-data" : "text-muted"}`}>{t(s.name)}</span>
              </a>
            </li>
          );
        })}
        <li className="min-w-0 flex-1 border-s border-line">
          <button
            onClick={() => setPanelOpen(!panelOpen)}
            aria-expanded={panelOpen}
            aria-controls="visit-panel"
            className={`flex w-full flex-col items-center gap-1 ${panelOpen ? "text-accent" : "text-muted"}`}
          >
            <Icon name="spark" size={20} />
            <span className="w-full truncate text-center text-[10px] leading-tight">{t(UI.visitShort)}</span>
          </button>
        </li>
      </ol>
    </nav>
  );
}
