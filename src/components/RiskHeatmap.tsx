// Rasin risk register rebuilt as an interactive 5×5 heat map. Toggle before/after treatment; each risk slides to its new cell.

import { useState } from "react";
import { LEVELS, RISKS, RISK_SUMMARY, levelOf, type Level } from "../data/risks";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { Icon } from "./icons/Icon";

type Phase = "before" | "after";
const N = 5;

export function RiskHeatmap({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { t } = useLang();
  const [phase, setPhase] = useState<Phase>("before");
  const [hover, setHover] = useState<string | null>(null);

  // Risks sharing a cell are stacked around the cell's centre.
  const pos = RISKS.map((r) => ({ r, at: r[phase] }));
  const stackIndex = (i: number) => {
    const same = pos.filter((p) => p.at[0] === pos[i].at[0] && p.at[1] === pos[i].at[1]);
    return { k: same.findIndex((p) => p.r.id === pos[i].r.id), n: same.length };
  };

  return (
    <figure className={`rounded-xl border border-line bg-surface p-4 md:p-6 ${className}`} data-inspect="work:rasin-center">
      {!compact && (
        <figcaption className="mb-5">
          <p className="mono mb-1 inline-flex items-center gap-1.5 text-xs text-data">
            <Icon name="heat" size={14} /> rasin-center / risk-register
          </p>
          <h3 className="text-xl font-semibold">{t(UI.heatTitle)}</h3>
          <p className="mt-1 text-sm text-muted">{t(UI.heatLead)}</p>
        </figcaption>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label={t(UI.treatment)}>
          {(["before", "after"] as Phase[]).map((p) => (
            <button
              key={p}
              aria-pressed={phase === p}
              onClick={() => setPhase(p)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${phase === p ? "bg-gold font-medium text-ink" : "text-muted hover:text-text"}`}
            >
              {t(UI[p])}
            </button>
          ))}
        </div>
        <dl className="flex gap-5 text-sm">
          <div>
            <dt className="text-xs text-muted">{t(UI.avgScore)}</dt>
            <dd className="num text-lg font-semibold">
              <span className={phase === "before" ? "text-text" : "text-muted line-through decoration-1"}>{RISK_SUMMARY.avgBefore}</span>
              <span className="text-muted"> → </span>
              <span className={phase === "after" ? "text-data" : "text-muted"}>{RISK_SUMMARY.avgAfter}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t(UI.reduction)}</dt>
            <dd className="num text-lg font-semibold text-data">−{RISK_SUMMARY.reduction}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
        {/* Grid */}
        <div className="flex gap-2">
          <div className="flex flex-col items-center justify-between py-1 text-[10px] text-muted">
            <span className="[writing-mode:vertical-rl] rotate-180 text-xs">{t(UI.impact)}</span>
          </div>
          <div className="flex-1">
            <div className="relative" role="img" aria-label={t(UI.heatAlt)}>
              <div className="grid aspect-square grid-cols-5 gap-1" aria-hidden="true">
                {Array.from({ length: N * N }, (_, i) => {
                  const impact = N - Math.floor(i / N);
                  const likelihood = (i % N) + 1;
                  const score = impact * likelihood;
                  const lv = LEVELS[levelOf(score)];
                  return (
                    <div key={i} className="relative rounded-[4px]" style={{ background: lv.color }}>
                      <span className="num absolute start-1 top-0.5 text-[10px]" style={{ color: lv.text }}>
                        {score}
                      </span>
                    </div>
                  );
                })}
              </div>
              {/* Risks: positioned over the grid, transition between before/after cells */}
              {pos.map(({ r, at: [l, imp] }, i) => {
                const { k, n } = stackIndex(i);
                const offset = (k - (n - 1) / 2) * 1.35; // rem
                return (
                  <span
                    key={r.id}
                    aria-hidden="true"
                    title={`${r.id} · ${t(r.name)}`}
                    onMouseEnter={() => setHover(r.id)}
                    onMouseLeave={() => setHover(null)}
                    className={`risk-chip mono absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-1.5 py-px text-[10px] font-semibold shadow-md transition-[inset,transform,background-color] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] rtl:translate-x-1/2 ${
                      hover === r.id ? "scale-125 border-ink bg-gold text-ink" : "border-white/60 bg-ink text-paper"
                    }`}
                    style={{
                      insetInlineStart: `${((l - 0.5) / N) * 100}%`,
                      top: `calc(${((N - imp + 0.5) / N) * 100}% + ${offset}rem)`,
                    }}
                  >
                    {r.id}
                  </span>
                );
              })}
            </div>
            <p className="mt-1 text-center text-xs text-muted">{t(UI.likelihood)}</p>
          </div>
        </div>

        {/* Register table */}
        <div className="min-w-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-start text-xs text-muted">
                  <th scope="col" className="py-2 pe-2 text-start font-normal">{t(UI.risk)}</th>
                  <th scope="col" className="px-2 py-2 text-start font-normal">{t(UI.before)}</th>
                  <th scope="col" className="px-2 py-2 text-start font-normal">{t(UI.after)}</th>
                  <th scope="col" className="ps-2 py-2 text-start font-normal">{t(UI.treatment)}</th>
                </tr>
              </thead>
              <tbody>
                {RISKS.map((r) => (
                  <tr
                    key={r.id}
                    onMouseEnter={() => setHover(r.id)}
                    onMouseLeave={() => setHover(null)}
                    className={`border-b border-line transition-colors last:border-0 ${hover === r.id ? "bg-surface-2" : ""}`}
                  >
                    <th scope="row" className="py-2 pe-2 text-start font-normal">
                      <span className="mono me-1.5 text-xs text-data">{r.id}</span>
                      {t(r.name)}
                    </th>
                    <td className="px-2 py-2"><Score lw={r.before} dim={phase !== "before"} /></td>
                    <td className="px-2 py-2"><Score lw={r.after} dim={phase !== "after"} /></td>
                    <td className="ps-2 py-2 text-muted">{t(r.treatment)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
            {(Object.keys(LEVELS) as Level[]).map((lv) => (
              <li key={lv} className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm" style={{ background: LEVELS[lv].color }} aria-hidden="true" />
                {t(LEVELS[lv].name)} <span className="num">{LEVELS[lv].range}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </figure>
  );
}

function Score({ lw: [l, i], dim }: { lw: [number, number]; dim: boolean }) {
  const { t } = useLang();
  const s = l * i;
  const lv = levelOf(s);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity ${dim ? "opacity-50" : ""}`} dir="ltr">
      <span className="num text-xs text-muted">{l}×{i} =</span>
      <span className="num rounded px-1.5 text-xs font-semibold" style={{ background: LEVELS[lv].color, color: LEVELS[lv].text }}>
        {s}
      </span>
      <span className="sr-only">{t(LEVELS[lv].name)}</span>
    </span>
  );
}
