// A work's viewer, opened from its card in a <dialog>: Render (the report pages, Power BI style, with zoom and
// arrow keys; Rasin starts with the interactive heat map) · Source (tools and how it was built) · Data (the
// real numbers) · Case study (rose farms and Rasin).

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { workById, type Media } from "../data/projects";
import { useLang } from "../lib/i18n";
import { usePage, type ViewerTab } from "../lib/page";
import { CaseSteps } from "./CaseStudy";
import { RiskHeatmap } from "./RiskHeatmap";
import { SanadakCover } from "./WorkGallery";
import { WorkImage } from "./WorkImage";

export function WorkModal() {
  const { viewing, closeWork } = usePage();
  const ref = useRef<HTMLDialogElement>(null);
  const work = viewing ? workById(viewing.id) : undefined;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (work && !d.open) d.showModal();
    if (!work && d.open) d.close();
  }, [work]);

  return (
    <dialog
      ref={ref}
      onClose={closeWork}
      onClick={(e) => e.target === ref.current && closeWork()}
      aria-labelledby="wm-title"
      className="viewer work-modal"
    >
      {work && viewing && <Body key={work.id} id={work.id} tab={viewing.tab} />}
    </dialog>
  );
}

function Body({ id, tab: startTab }: { id: string; tab: ViewerTab }) {
  const { s, dir } = useLang();
  const { closeWork } = usePage();
  const w = workById(id)!;
  const tx = s.works[id as keyof typeof s.works];
  const uid = useId();
  const tabs: ViewerTab[] = ["render", "source", "data", ...(w.caseStudy ? (["case"] as const) : [])];
  const [tab, setTab] = useState<ViewerTab>(tabs.includes(startTab) ? startTab : "render");

  const onTabKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const step = (e.key === "ArrowRight") === (dir === "ltr") ? 1 : -1;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    setTab(next);
    document.getElementById(`${uid}-${next}`)?.focus();
  };

  return (
    <div className="wm" style={{ "--hue": w.hue, "--w-deep": w.colors[0], "--w-accent": w.colors[1] } as CSSProperties}>
      <header className="wm-head">
        <div className="min-w-0">
          <p className="c">{tx.label}</p>
          <h2 id="wm-title">{tx.title}</h2>
        </div>
        <div className="wm-tools">
          {w.url && (
            <a href={w.url} target="_blank" rel="noopener noreferrer" className="wm-link">
              {s.work.openWork}
            </a>
          )}
          <button type="button" className="x" onClick={closeWork} aria-label={s.viewer.close} autoFocus>
            ✕
          </button>
        </div>
      </header>

      <div role="tablist" aria-label={tx.title} className="wm-tabs">
        {tabs.map((t, i) => (
          <button
            key={t}
            id={`${uid}-${t}`}
            role="tab"
            type="button"
            aria-selected={tab === t}
            aria-controls={`${uid}-panel`}
            tabIndex={tab === t ? 0 : -1}
            onClick={() => setTab(t)}
            onKeyDown={(e) => onTabKey(e, i)}
          >
            {s.viewer.tabs[t]}
          </button>
        ))}
      </div>

      <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-${tab}`} className="wm-panel">
        {tab === "render" && <Pages id={id} />}
        {tab === "source" && (
          <div className="wm-pad">
            <h3 className="wm-h">{s.viewer.tools}</h3>
            <ul className="wm-tools-list">
              {w.tools.map((tool) => (
                <li key={tool} dir="ltr">{tool}</li>
              ))}
            </ul>
            <h3 className="wm-h">{s.viewer.howBuilt}</h3>
            <ul className="wm-build">
              {tx.build.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        )}
        {tab === "data" && (
          <dl className="wm-metrics">
            {w.metrics.map((v, i) => (
              <div key={i}>
                <dt>{tx.metrics[i]}</dt>
                <dd className="num">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {tab === "case" && (
          <div className="wm-pad">
            <CaseSteps id={id} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Report pages with tabs along the bottom (Power BI style), click to zoom, arrows to turn pages. */
function Pages({ id }: { id: string }) {
  const { s, dir } = useLang();
  const w = workById(id)!;
  const tx = s.works[id as keyof typeof s.works];
  const media = tx.media as Record<string, { tab: string; alt: string }>;
  type Page = { key: string; tab: string; media?: Media };
  const pages: Page[] = [
    ...(id === "rasin-center" ? [{ key: "interactive", tab: s.viewer.interactive }] : []),
    ...w.media.filter((m) => m.ready).map((m) => ({ key: m.file, tab: media[m.file]?.tab ?? m.file, media: m })),
  ];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || zoom) return;
      if ((e.target as HTMLElement).closest("[role=tab], button[aria-pressed]")) return;
      e.preventDefault();
      setI((n) => (n + ((e.key === "ArrowRight") !== (dir === "rtl") ? 1 : -1) + pages.length) % pages.length);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [zoom, pages.length, dir]);

  if (pages.length === 0) {
    return (
      <div className="wm-pad">
        <SanadakCover work={w} />
      </div>
    );
  }

  const page = pages[i];
  const go = (n: number) => {
    setI((n + pages.length) % pages.length);
    setZoom(false);
  };

  return (
    <div className="pages">
      <p className="pages-meta">
        {s.viewer.page} <span className="num">{i + 1}</span> {s.viewer.of} <span className="num">{pages.length}</span> · {page.tab}
      </p>
      <div className={zoom ? "canvas zoom" : "canvas"}>
        {page.media ? (
          <figure>
            <button type="button" onClick={() => setZoom((z) => !z)} aria-label={zoom ? s.viewer.zoomOut : s.viewer.zoomIn} className="zoom-btn">
              <WorkImage media={page.media} alt={media[page.media.file]?.alt ?? tx.title} eager sizes={zoom ? "1920px" : "(min-width: 900px) 900px, 100vw"} />
            </button>
            <figcaption>{media[page.media.file]?.alt}</figcaption>
          </figure>
        ) : (
          <RiskHeatmap compact />
        )}
        {pages.length > 1 && (
          <>
            <button type="button" className="nav-btn prev" onClick={() => go(i - 1)} aria-label={s.viewer.prev}>
              {dir === "rtl" ? "→" : "←"}
            </button>
            <button type="button" className="nav-btn next" onClick={() => go(i + 1)} aria-label={s.viewer.next}>
              {dir === "rtl" ? "←" : "→"}
            </button>
          </>
        )}
      </div>
      {pages.length > 1 && (
        <nav className="page-tabs" aria-label={s.viewer.reportPages}>
          {pages.map((p, n) => (
            <button key={p.key} type="button" aria-current={n === i ? "page" : undefined} onClick={() => go(n)}>
              {p.tab}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
