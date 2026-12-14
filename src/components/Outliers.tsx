// «القيم الخارجة»: a scatter plot where the core-major skills form a quiet cluster
// and the skills beyond the major sit far away, glowing gold. Mobile gets a card list.

import { useState } from "react";
import { PROJECTS, SKILLS } from "../agent/knowledge";
import { BEYOND, workById } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { Section } from "./Section";

const W = 640;
const H = 380;

// Core skills = the agent's skills that some work proves. Placed on a golden-angle spiral around the cluster centre.
const CORE = SKILLS.filter((s) => PROJECTS.some((p) => p.skills.includes(s.id))).map((s, i) => {
  const r = 14 * Math.sqrt(i + 1);
  const a = i * 2.39996;
  return { id: s.id, name: s.name, x: 170 + r * Math.cos(a) * 1.25, y: 215 + r * Math.sin(a) };
});

// Outliers: fixed positions far from the cluster.
const SPOTS = [
  { x: 480, y: 92 },
  { x: 528, y: 196 },
  { x: 505, y: 305 },
  { x: 330, y: 62 },
  { x: 335, y: 318 },
];
const OUT = BEYOND.map((b, i) => ({ ...b, ...SPOTS[i % SPOTS.length] }));

export function Outliers() {
  const { t } = useLang();
  const { openWork } = usePage();
  const [active, setActive] = useState(OUT[0].id);
  const [coreHover, setCoreHover] = useState<string | null>(null);
  const sel = OUT.find((o) => o.id === active)!;

  const works = (ids: string[]) =>
    ids.length > 0 && (
      <div className="mt-4">
        <p className="text-xs text-muted">{t(UI.relatedWork)}</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {ids.map((id) => (
            <li key={id}>
              <button
                onClick={() => openWork(id)}
                className="rounded-md border border-line px-2.5 py-1 text-xs transition hover:border-gold hover:text-accent"
              >
                {t(workById(id)!.name)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <Section id="outliers" index="04" title={t(UI.sections.outliers)} lead={t(UI.outliersLead)}>
      {/* Desktop: scatter + detail card */}
      <div className="hidden gap-6 md:grid md:grid-cols-[1.5fr_1fr]">
        <figure className="rounded-xl border border-line bg-surface p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group" aria-label={t(UI.scatterAlt)}>
            <defs>
              <radialGradient id="glow">
                <stop offset="0" stopColor="var(--gold)" stopOpacity=".55" />
                <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
              </radialGradient>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="var(--line)" />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#grid)" />
            <path d={`M30 ${H - 24}H${W - 10}M30 ${H - 24}V10`} stroke="var(--line-strong)" />
            <text x={W - 12} y={H - 8} textAnchor="end" className="fill-[var(--muted)] text-[11px]">
              {t(UI.distance)} →
            </text>

            {/* Core cluster */}
            <ellipse cx="170" cy="215" rx="88" ry="72" fill="none" stroke="var(--line-strong)" strokeDasharray="3 5" />
            <text x="170" y="128" textAnchor="middle" className="fill-[var(--muted)] text-[12px]">
              {t(UI.coreCluster)} · {CORE.length}
            </text>
            {CORE.map((c) => (
              <g key={c.id} onMouseEnter={() => setCoreHover(c.id)} onMouseLeave={() => setCoreHover(null)}>
                <circle cx={c.x} cy={c.y} r={coreHover === c.id ? 7 : 5} fill="var(--data)" opacity={coreHover === c.id ? 1 : 0.55} className="transition-all" />
                {coreHover === c.id && (
                  <text x={c.x} y={c.y - 11} textAnchor="middle" className="fill-[var(--text)] text-[11px] font-medium">
                    {c.name}
                  </text>
                )}
                <title>{c.name}</title>
              </g>
            ))}

            {/* Outliers */}
            {OUT.map((o) => {
              const on = o.id === active;
              return (
                <g
                  key={o.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={t(o.name)}
                  onClick={() => setActive(o.id)}
                  onMouseEnter={() => setActive(o.id)}
                  onFocus={() => setActive(o.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setActive(o.id))}
                  className="cursor-pointer outline-none [&:focus-visible>circle:nth-child(2)]:stroke-[var(--data)]"
                  data-inspect={`outlier:${o.id}`}
                >
                  <circle cx={o.x} cy={o.y} r={on ? 34 : 24} fill="url(#glow)" className={on ? "pulse" : ""} />
                  <circle cx={o.x} cy={o.y} r={on ? 9 : 7} fill="var(--gold)" stroke={on ? "var(--text)" : "none"} strokeWidth="2" className="transition-all" />
                  <text x={o.x} y={o.y + (o.y > 250 ? -16 : 24)} textAnchor="middle" className={`text-[12px] ${on ? "fill-[var(--text)] font-semibold" : "fill-[var(--muted)]"}`}>
                    {t(o.name)}
                  </text>
                </g>
              );
            })}
          </svg>
          <figcaption className="sr-only">{t(UI.scatterAlt)}</figcaption>
        </figure>

        <div className="self-center rounded-xl border border-gold/50 bg-surface p-5 shadow-[0_0_40px_-20px_var(--gold)]" aria-live="polite">
          <p className="mono text-xs text-accent">outlier · {sel.id}</p>
          <h3 className="mt-1 text-xl font-semibold">{t(sel.name)}</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed">
            {sel.evidence.map((e) => (
              <li key={e.en} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                {t(e)}
              </li>
            ))}
          </ul>
          {works(sel.projectIds)}
        </div>
      </div>

      {/* Mobile: cards */}
      <ul className="space-y-3 md:hidden">
        {OUT.map((o) => (
          <li key={o.id} className="rounded-xl border border-line bg-surface p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <span className="size-2.5 rounded-full bg-gold shadow-[0_0_10px_var(--gold)]" aria-hidden="true" />
              {t(o.name)}
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
              {o.evidence.map((e) => (
                <li key={e.en}>{t(e)}</li>
              ))}
            </ul>
            {works(o.projectIds)}
          </li>
        ))}
      </ul>
    </Section>
  );
}
