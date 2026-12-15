// The works as a horizontal gallery (design/prototype-v3.html): scroll-snap, buttons and arrow keys, cards that
// tilt toward the mouse with a glow that follows it, and on touch screens tilt by their distance from the
// middle while swiping. Clicking a card opens its viewer; rose farms and Rasin also open a case study.
// A filter from Sana or the Ctrl/⌘ K bar dims the cards that don't match.

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { WORKS, coverMedia, type Work } from "../data/projects";
import { useLang } from "../lib/i18n";
import { filterLabel, matchesFilter, usePage } from "../lib/page";
import { WorkImage } from "./WorkImage";

const GAP = 24;

export function WorkGallery() {
  const { s, lang, dir } = useLang();
  const { filter, setFilter } = usePage();
  const rail = useRef<HTMLDivElement>(null);

  // Scroll by one card in reading order (RTL scrolls toward negative x).
  const step = (d: 1 | -1) => {
    const r = rail.current;
    const card = r?.querySelector<HTMLElement>(".card");
    if (!r || !card) return;
    const sign = dir === "rtl" ? -1 : 1;
    r.scrollBy({ left: d * sign * (card.offsetWidth + GAP), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const onRailKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const forward = (e.key === "ArrowLeft") === (dir === "rtl");
    step(forward ? 1 : -1);
  };

  // Touch screens: tilt each card by its distance from the middle of the rail.
  useEffect(() => {
    const r = rail.current;
    if (!r || !matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const tilt = () => {
      raf = 0;
      const rr = r.getBoundingClientRect(), mid = rr.left + rr.width / 2;
      r.querySelectorAll<HTMLElement>(".card").forEach((c) => {
        const b = c.getBoundingClientRect(), o = Math.max(-1, Math.min(1, (b.left + b.width / 2 - mid) / rr.width));
        c.style.transform = `perspective(900px) rotateY(${o * -18}deg) scale(${1 - Math.abs(o) * 0.08})`;
        c.style.setProperty("--mx", `${50 - o * 60}%`);
      });
    };
    const onScroll = () => !raf && (raf = requestAnimationFrame(tilt));
    r.addEventListener("scroll", onScroll, { passive: true });
    tilt();
    return () => {
      r.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [dir]);

  // A new filter: bring the first matching card into view.
  useEffect(() => {
    if (!filter) return;
    const first = rail.current?.querySelector<HTMLElement>(".card:not(.dim)");
    first?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [filter]);

  const shown = WORKS.filter((w) => matchesFilter(w, filter)).length;

  return (
    <section id="work" data-s="work" className="sec sec-work" aria-labelledby="work-h" tabIndex={-1}>
      <div className="hd">
        <div className="rv">
          <span className="k">{s.work.code}{filter ? shown : WORKS.length}</span>
        </div>
        <h2 id="work-h" className="rv">{s.work.title}</h2>
        <div className="arrows rv">
          <button type="button" onClick={() => step(1)} aria-label={s.work.next}>→</button>
          <button type="button" onClick={() => step(-1)} aria-label={s.work.prev}>←</button>
          {filter && (
            <button type="button" className="filter-chip" onClick={() => setFilter(null)}>
              {s.work.showing}
              <b>{filterLabel(filter, s.data.fields, lang)}</b>
              <span aria-hidden="true">✕</span>
              <span className="sr-only">{s.work.showAll}</span>
            </button>
          )}
        </div>
      </div>
      <div ref={rail} className="rail" tabIndex={0} role="region" aria-label={s.work.rail} onKeyDown={onRailKey}>
        {WORKS.map((w, i) => (
          <Card key={w.id} work={w} index={i} dim={!matchesFilter(w, filter)} />
        ))}
      </div>
      <p className="sr-only">{s.work.scene}</p>
    </section>
  );
}

function Card({ work: w, index, dim }: { work: Work; index: number; dim: boolean }) {
  const { s } = useLang();
  const { openWork, openCase } = usePage();
  const tx = s.works[w.id as keyof typeof s.works];
  const cover = coverMedia(w);
  const hover = useRef(typeof matchMedia !== "undefined" && matchMedia("(hover: hover)").matches);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!hover.current || e.pointerType !== "mouse") return;
    const c = e.currentTarget, r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 10}deg) rotateX(${(0.5 - y) * 8}deg)`;
    c.style.setProperty("--mx", `${x * 100}%`);
    c.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = (e: PointerEvent<HTMLElement>) => {
    if (hover.current) e.currentTarget.style.transform = "";
  };

  return (
    <article
      className={dim ? "card dim" : "card"}
      style={{ "--hue": w.hue, transitionDelay: `${index * 90}ms` } as CSSProperties}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-labelledby={`card-${w.id}`}
      data-work={w.id}
    >
      {/* The whole card opens the viewer. */}
      <button type="button" className="card-open" onClick={() => openWork(w.id)} aria-label={`${s.work.viewerFor}${tx.title}`} />
      {cover ? (
        <div className="im">
          <WorkImage media={cover} alt={(tx.media as Record<string, { alt: string }>)[cover.file]?.alt ?? tx.title} sizes="(min-width: 600px) 540px, 82vw" />
        </div>
      ) : (
        <SanadakCover work={w} />
      )}
      <div className="tx">
        <div className="c">{tx.label}</div>
        <h3 id={`card-${w.id}`} data-name>{tx.title}</h3>
        <p>{tx.desc}</p>
        <div className="acts">
          {w.url ? (
            <a href={w.url} target="_blank" rel="noopener noreferrer">{s.work.openWork}</a>
          ) : (
            <button type="button" className="as-link" onClick={() => openWork(w.id)}>{s.work.openViewer}</button>
          )}
          {w.caseStudy && (
            <button type="button" className="csb" onClick={() => openCase(w.id)}>{s.work.caseStudy}</button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Text cover (prototype's .sanad) until public/work/sanadak.png exists: weeks, budget, risks. */
export function SanadakCover({ work: w }: { work: Work }) {
  const { s, lang } = useLang();
  const sep = lang === "ar" ? "، " : ", ";
  const short = (v: string) => v.replace(/,000$/, "K");
  const [weeks, budget, risks] = w.metrics;
  return (
    <div className="sanad" role="img" aria-label={`${s.works[w.id as keyof typeof s.works].title}: ${weeks} ${s.work.cover.weeks}${sep}${budget} ${s.work.cover.sar}${sep}${risks} ${s.work.cover.risks}`}>
      <div aria-hidden="true">
        <span><b className="num">{weeks}</b>{s.work.cover.weeks}</span>
        <span><b className="num">{short(budget)}</b>{s.work.cover.sar}</span>
        <span><b className="num">{risks}</b>{s.work.cover.risks}</span>
      </div>
    </div>
  );
}
