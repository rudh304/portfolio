// Power BI–style viewer: the report page on a canvas, page tabs along the bottom, click to zoom.
// Rasin also gets an "Interactive" first page with the rebuilt heat map.

import { useEffect, useRef, useState } from "react";
import type { Bi } from "../agent/knowledge";
import { workById, type Media } from "../data/projects";
import { UI } from "../data/ui";
import { useLang } from "../lib/i18n";
import { usePage } from "../lib/page";
import { Icon } from "./icons/Icon";
import { RiskHeatmap } from "./RiskHeatmap";
import { WorkImage } from "./WorkImage";

export function Viewer() {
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
      aria-labelledby="viewer-title"
      className="viewer m-auto h-[100dvh] max-h-none w-full max-w-none bg-transparent p-0 text-text backdrop:bg-ink/80 backdrop:backdrop-blur-sm md:h-[92dvh] md:w-[min(1200px,94vw)]"
    >
      {work && <ViewerBody key={work.id} id={work.id} startPage={viewing!.page} />}
    </dialog>
  );
}

function ViewerBody({ id, startPage }: { id: string; startPage: number }) {
  const { t } = useLang();
  const { closeWork } = usePage();
  const w = workById(id)!;
  const interactive = w.id === "rasin-center";
  type Page = { key: string; tab: Bi; media?: Media };
  const pages: Page[] = [...(interactive ? [{ key: "interactive", tab: UI.interactive }] : []), ...w.media.filter((m) => m.ready).map((m) => ({ key: m.file, tab: m.tab, media: m }))];
  const [i, setI] = useState(Math.min(startPage, pages.length - 1));
  const [zoom, setZoom] = useState(false);
  const page = pages[i];
  const tabsRef = useRef<HTMLElement>(null);

  const go = (n: number) => {
    setI((n + pages.length) % pages.length);
    setZoom(false);
  };

  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [i]);

  // Arrow keys flip pages (mirrored in RTL). Listening on window: focus may sit on the <dialog> itself.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (zoom) return; // zoomed: arrows scroll the image
      const rtl = document.documentElement.dir === "rtl";
      e.preventDefault();
      setI((n) => (n + ((e.key === "ArrowRight") !== rtl ? 1 : -1) + pages.length) % pages.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, pages.length]);

  return (
    <div
      className="flex h-full flex-col overflow-hidden border-line bg-bg md:rounded-xl md:border"
      style={{ "--w-deep": w.colors[0], "--w-accent": w.colors[1] } as React.CSSProperties}
    >
      {/* Title bar */}
      <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5">
        <span className="h-6 w-1 rounded-full bg-[linear-gradient(var(--w-accent),var(--w-deep))]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="viewer-title" className="truncate font-semibold">{t(w.name)}</h2>
          <p className="mono text-[11px] text-muted">
            {t(UI.page)} <span className="num">{i + 1}</span> {t(UI.of)} <span className="num">{pages.length}</span> · {t(page.tab)}
          </p>
        </div>
        {page.media && (
          <button onClick={() => setZoom((z) => !z)} aria-pressed={zoom} className="rounded-md border border-line p-2 text-muted hover:text-text" title={t(zoom ? UI.zoomOut : UI.zoomIn)}>
            <Icon name={zoom ? "minus" : "zoom"} size={18} />
            <span className="sr-only">{t(zoom ? UI.zoomOut : UI.zoomIn)}</span>
          </button>
        )}
        <button onClick={closeWork} autoFocus className="rounded-md border border-line p-2 text-muted hover:text-text">
          <Icon name="close" size={18} />
          <span className="sr-only">{t(UI.close)}</span>
        </button>
      </div>

      {/* Canvas */}
      <div className={`relative flex-1 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_srgb,var(--w-deep)_35%,transparent),transparent_70%)] ${zoom ? "overflow-auto" : "overflow-hidden"}`}>
        {page.media ? (
          <figure className={`flex flex-col p-3 md:p-6 ${zoom ? "" : "h-full items-center"}`}>
            <button
              onClick={() => setZoom((z) => !z)}
              className={`block ${zoom ? "w-[max(100%,1400px)] cursor-zoom-out" : "min-h-0 flex-1 cursor-zoom-in"} overflow-hidden rounded-md`}
              aria-label={t(zoom ? UI.zoomOut : UI.zoomIn)}
            >
              <WorkImage
                media={page.media}
                eager
                sizes={zoom ? "1920px" : "(min-width: 768px) 1200px, 100vw"}
                className={zoom ? "" : "!h-full !w-auto max-w-full object-contain"}
              />
            </button>
            <figcaption className="mx-auto mt-3 max-w-3xl text-center text-xs leading-relaxed text-muted">{t(page.media.alt)}</figcaption>
          </figure>
        ) : (
          <div className="h-full overflow-auto p-3 md:p-6">
            <RiskHeatmap compact className="mx-auto max-w-4xl" />
          </div>
        )}

        {pages.length > 1 && (
          <>
            <NavBtn side="start" label={t(UI.prev)} onClick={() => go(i - 1)} />
            <NavBtn side="end" label={t(UI.next)} onClick={() => go(i + 1)} />
          </>
        )}
      </div>

      {/* Page tabs, Power BI style */}
      {pages.length > 1 && (
        <nav ref={tabsRef} aria-label={t(UI.reportPages)} className="flex shrink-0 gap-px overflow-x-auto border-t border-line bg-surface">
          {pages.map((p, n) => (
            <button
              key={p.key}
              data-i={n}
              aria-current={n === i ? "page" : undefined}
              onClick={() => go(n)}
              className={`shrink-0 border-t-2 px-4 py-2.5 text-sm whitespace-nowrap transition ${
                n === i ? "border-[var(--w-accent)] bg-bg font-medium text-text" : "border-transparent text-muted hover:bg-surface-2 hover:text-text"
              }`}
            >
              {t(p.tab)}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

function NavBtn({ side, label, onClick }: { side: "start" | "end"; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`absolute top-1/2 ${side === "start" ? "start-2" : "end-2"} -translate-y-1/2 rounded-full border border-line bg-surface/90 p-2 text-muted shadow-lg backdrop-blur hover:text-text`}
    >
      <Icon name="chevron" size={18} className={side === "start" ? "ltr:-scale-x-100" : "rtl:-scale-x-100"} />
      <span className="sr-only">{label}</span>
    </button>
  );
}
