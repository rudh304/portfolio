// One work, three views: Render (image), Source (tools and how it was built), Data (the real numbers).

import { useId, useState, type CSSProperties } from "react";
import { COURSES, KINDS, type Work } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { Icon, type IconName } from "./icons/Icon";
import { WorkImage } from "./WorkImage";

type View = "render" | "source" | "data";
const VIEWS: { id: View; icon: IconName }[] = [
  { id: "render", icon: "render" },
  { id: "source", icon: "source" },
  { id: "data", icon: "data" },
];

// knowledge.ts writes team text mid-sentence ("team project…"); capitalize it when it starts a line.
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function WorkCard({ work: w }: { work: Work }) {
  const { t } = useLang();
  const { openWork } = usePage();
  const [view, setView] = useState<View>("render");
  const uid = useId();
  const cover = w.media[0];

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const dir = document.documentElement.dir === "rtl" ? -1 : 1;
    const step = e.key === "ArrowRight" ? dir : e.key === "ArrowLeft" ? -dir : 0;
    if (!step) return;
    e.preventDefault();
    const next = VIEWS[(i + step + VIEWS.length) % VIEWS.length].id;
    setView(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  return (
    <article
      className="work-card group flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow)]"
      style={{ "--w-deep": w.colors[0], "--w-accent": w.colors[1] } as CSSProperties}
      data-inspect={`work:${w.id}`}
      aria-labelledby={`${uid}-title`}
    >
      <div className="h-1 bg-[linear-gradient(90deg,var(--w-deep),var(--w-accent))]" aria-hidden="true" />

      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <p className="mono truncate text-[11px] text-data">
            {t(KINDS[w.kind])}
            {w.course && <span className="text-muted"> · {t(COURSES[w.course])}</span>}
          </p>
          <h3 id={`${uid}-title`} className="mt-1 text-lg leading-snug font-semibold">
            {t(w.name)}
          </h3>
        </div>
        <div role="tablist" aria-label={t(UI.viewsHint)} className="flex shrink-0 rounded-lg border border-line p-0.5" dir="ltr">
          {VIEWS.map((v, i) => (
            <button
              key={v.id}
              id={`${uid}-tab-${v.id}`}
              role="tab"
              aria-selected={view === v.id}
              aria-controls={`${uid}-panel`}
              tabIndex={view === v.id ? 0 : -1}
              title={t(UI.views[v.id])}
              onClick={() => setView(v.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`rounded-md p-1.5 transition ${view === v.id ? "bg-surface-2 text-data" : "text-muted hover:text-text"}`}
            >
              <Icon name={v.icon} size={16} />
              <span className="sr-only">{t(UI.views[v.id])}</span>
            </button>
          ))}
        </div>
      </div>

      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab-${view}`} className="mt-3">
        {view === "render" && (
          <div className="px-4">
            {cover && cover.ready ? (
              <button
                onClick={() => openWork(w.id)}
                className="relative block w-full overflow-hidden rounded-lg border border-line bg-[var(--w-deep)]"
                aria-label={`${t(UI.openViewer)}: ${t(w.name)}`}
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <WorkImage
                    media={cover}
                    sizes="(min-width: 1280px) 400px, (min-width: 768px) 45vw, 100vw"
                    className="h-full object-cover object-top transition duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                {w.media.length > 1 && (
                  <span className="mono absolute end-2 bottom-2 rounded bg-ink/80 px-2 py-0.5 text-[11px] text-paper">
                    {w.media.length} {t(UI.pages)}
                  </span>
                )}
              </button>
            ) : (
              cover && <WorkImage media={cover} colors={w.colors} className="aspect-[16/10] rounded-lg" />
            )}
          </div>
        )}

        {view === "source" && (
          <div className="mx-4 rounded-lg border border-line bg-bg p-3 text-sm">
            <p className="mono text-[11px] text-muted" dir="ltr">
              &lt;work id="{w.id}"&gt;
            </p>
            <p className="mt-2 text-xs text-muted">{t(UI.tools)}</p>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {w.tools.map((tool) => (
                <li key={tool} className="mono rounded border border-line px-2 py-0.5 text-xs text-data" dir="ltr">
                  {tool}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">{t(UI.howBuilt)}</p>
            <ul className="mt-1 space-y-1.5">
              {w.build.map((b) => (
                <li key={b.en} className="flex gap-2 leading-relaxed">
                  <span className="mono text-data" aria-hidden="true">›</span>
                  <span>{t(b)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {view === "data" && (
          <dl className="mx-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
            {w.metrics.map((m) => (
              <div key={m.label.en} className="flex flex-col-reverse justify-end bg-bg p-2.5">
                <dt className="mt-0.5 text-[11px] leading-snug text-muted">{t(m.label)}</dt>
                <dd className="num text-start text-lg leading-tight font-semibold text-data">{m.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-4 pt-3 pb-4 text-sm">
        <p className="leading-relaxed text-muted">{t(w.summary)}</p>
        <p className="text-xs">
          <span className="text-muted">{w.team ? capitalize(t(w.team)) : t(UI.individual)}</span>
          {w.team && (
            <>
              <span className="text-muted"> · {t(UI.role)}: </span>
              <span className={w.role ? "" : "text-muted italic"}>{w.role ? t(w.role) : t(UI.roleUnset)}</span>
            </>
          )}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {w.media.some((m) => m.ready) && (
            <button
              onClick={() => openWork(w.id)}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs transition hover:border-data hover:text-data"
            >
              <Icon name="zoom" size={14} /> {t(UI.openViewer)}
            </button>
          )}
          {w.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1 text-xs transition hover:border-data hover:text-data"
            >
              <Icon name="external" size={14} className="rtl:-scale-x-100" /> {t(l.label)}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}
