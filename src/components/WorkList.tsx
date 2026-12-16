// The works as a list of big names, no cards. Each work is one row under a thin line: a small number (IBM Plex
// Mono), the name in El Messiri, and its kind or tool in small grey on the other side.
//   Computer: on hover the name slides in a little and takes the work's colour, the other names fade to 35%, the
//   description fades in under the name, and the work's picture (~360×225, 12 px corners, no frame) follows the
//   cursor with soft easing, tilting with the motion and growing as it appears. Sanadak has no picture: its three
//   numbers follow instead. Reduced motion: the picture moves without easing or tilt.
//   Every row keeps room for the picture: names wrap onto two lines rather than reach into it.
//   Below 900 px (and on touch screens): a row opens in place (accordion): the picture at full width, the description, «افتح العمل» and
//   «دراسة الحالة» when there is one. No following picture.
// Clicking a row opens the viewer (the case study is a tab there). Filters above: text links separated by «·»,
// the chosen one in gold. Staying 6 s on the rose farms or Rasin tells Sana (event "sana-dwell", SanaSpark.tsx).

import { Fragment, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { CATEGORIES, type Category } from "../agent/knowledge";
import { WORKS, coverMedia, type Work } from "../data/projects";
import { useLang } from "../lib/i18n";
import { filterLabel, matchesFilter, usePage } from "../lib/page";
import { noteOpened } from "../lib/visitor";
import { WorkImage } from "./WorkImage";

const DWELL_MS = 6000;
const PIC = [360, 225] as const;
const PIC_SMALL = [240, 150] as const; // up to 1100 px (1024)
const media = (q: string) => typeof matchMedia !== "undefined" && matchMedia(q).matches;
const pad = (n: number) => String(n).padStart(2, "0");

export function WorkList() {
  const { s, lang, dir } = useLang();
  const { filter, setFilter, openWork, openCase } = usePage();
  const [hover, setHover] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [fine] = useState(() => media("(hover: hover) and (pointer: fine)") && !media("(max-width: 899px)"));
  const [still] = useState(() => media("(prefers-reduced-motion: reduce)"));
  const pic = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const rtl = dir === "rtl";

  // The picture lives in the empty space between the hovered row's name and its kind (left half of the row in
  // Arabic, right in English): it follows the cursor up and down with soft easing and moves sideways only inside
  // that space. Every name, description, kind and the filters are obstacles; each frame the picture's rectangle is
  // checked against them (getBoundingClientRect) and it hides rather than touch one.
  const hoverRef = useRef<string | null>(null);
  hoverRef.current = hover;
  useEffect(() => {
    if (!fine) return;
    const m = { x: innerWidth / 2, y: innerHeight / 2 };
    const p = { x: -1, y: -1, s: 0.85 }; // s: grows in as it appears (inside the transform, around its centre)
    const range = document.createRange();
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      m.x = e.clientX;
      m.y = e.clientY;
    };
    const textBox = (el: Element) => {
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const frame = () => {
      const el = pic.current, id = hoverRef.current;
      const row = id ? listRef.current?.querySelector<HTMLElement>(`[data-work="${id}"]`) : null;
      if (!el || !row) {
        p.x = -1;
        p.s = 0.85;
        raf = requestAnimationFrame(frame);
        return;
      }
      const [W, H] = innerWidth <= 1100 ? PIC_SMALL : PIC;
      el.style.width = `${W}px`;
      el.style.height = `${H}px`;
      const gap = 16; // clear of the text, including the slight tilt
      const obstacles = [
        ...[...document.querySelectorAll("#work .wname, #work .wtype, #work .w-filters")].map(textBox),
        ...[...document.querySelectorAll("#work li.on .wdesc")].map(textBox),
      ].filter((b) => b.width > 0);
      // The space in the hovered row between its kind and its name (and description).
      const name = textBox(row.querySelector(".wname")!), desc = row.querySelector(".wdesc"), kind = textBox(row.querySelector(".wtype")!);
      const nameBox = desc && desc.textContent ? textBox(desc) : null;
      const nameEdge = rtl ? Math.min(name.left, nameBox?.left ?? Infinity) : Math.max(name.right, nameBox?.right ?? -Infinity);
      const rowBox = row.getBoundingClientRect();
      /** The free span at a given height: the row's space, narrowed by any text at that height. */
      const zone = (y: number) => {
        let lo = rtl ? kind.right + gap : nameEdge + gap;
        let hi = rtl ? nameEdge - gap : kind.left - gap;
        for (const b of obstacles) {
          if (b.bottom + gap <= y - H / 2 || b.top - gap >= y + H / 2) continue;
          if ((b.left + b.right) / 2 > (lo + hi) / 2) hi = Math.min(hi, b.left - gap);
          else lo = Math.max(lo, b.right + gap);
        }
        return [lo, hi] as const;
      };
      // The height nearest the cursor where it fits (still beside the hovered row); then ease toward it.
      let goal: number | null = null;
      for (let d = 0; d <= H && goal === null; d += 12)
        for (const y of d ? [m.y + d, m.y - d] : [m.y]) {
          if (y - H / 2 > rowBox.bottom - 12 || y + H / 2 < rowBox.top + 12) continue;
          const [a, b] = zone(y);
          if (b - a >= W) {
            goal = y;
            break;
          }
        }
      const fits = goal !== null;
      let ty = goal ?? m.y;
      if (fits && !(p.x < 0 || still)) {
        const eased = p.y + (ty - p.y) * 0.1;
        const [a, b] = zone(eased);
        if (b - a >= W) ty = eased; // easing never carries it into text
      }
      const [lo, hi] = zone(ty);
      const tx = fits ? Math.max(lo, Math.min(hi - W, m.x - W / 2)) : lo;
      const first = p.x < 0 || still;
      let x = first ? tx : p.x + (tx - p.x) * 0.1;
      if (x < lo || x + W > hi) x = tx; // easing never carries it into text
      const tilt = still ? 0 : Math.max(-2.5, Math.min(2.5, (x - p.x) * 0.3));
      p.x = x;
      p.y = ty;
      el.classList.toggle("blocked", !fits);
      p.s = still ? 1 : p.s + (1 - p.s) * 0.15;
      el.style.transform = `translate(${x}px, ${ty - H / 2}px) rotate(${tilt}deg) scale(${p.s})`;
      raf = requestAnimationFrame(frame);
    };
    addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(frame);
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [fine, still, rtl]);

  // Six seconds on a work: Sana may offer to tell its finding.
  const active = fine ? hover : opened;
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => dispatchEvent(new CustomEvent("sana-dwell", { detail: active })), DWELL_MS);
    return () => clearTimeout(id);
  }, [active]);

  const shown = WORKS.filter((w) => matchesFilter(w, filter));
  const cats = Object.keys(CATEGORIES) as Category[];
  const skillFilter = filter && !(filter in CATEGORIES) ? filter : null;
  const hovered = hover ? WORKS.find((w) => w.id === hover) : null;

  return (
    <section id="work" data-s="work" className="sec sec-work" aria-labelledby="work-h" tabIndex={-1}>
      <div className="rv">
        <span className="k">{s.work.code}{shown.length}</span>
      </div>
      <h2 id="work-h" className="rv">{s.work.title}</h2>
      <p className="w-filters rv" aria-label={s.work.filters}>
        {[null, ...cats, ...(skillFilter ? [skillFilter] : [])].map((f, i) => (
          <Fragment key={f ?? "all"}>
            {i > 0 && <span aria-hidden="true"> · </span>}
            <button type="button" className={filter === f ? "tl on" : "tl"} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === null ? s.work.all : filterLabel(f, s.data.fields, lang)}
            </button>
          </Fragment>
        ))}
      </p>

      <ol ref={listRef} className={"wlist rv" + (fine ? " follow" : "") + (hover ? " hovering" : "")} onMouseLeave={() => setHover(null)}>
        {shown.map((w) => {
          const tx = s.works[w.id as keyof typeof s.works];
          const n = WORKS.indexOf(w) + 1;
          const isOpen = opened === w.id;
          return (
            <li key={w.id} data-work={w.id} className={(hover === w.id ? "on" : "") + (isOpen ? " open" : "")} style={{ "--hue": w.hue } as CSSProperties}>
              <button
                type="button"
                className="wrow"
                onClick={() => {
                  if (fine) return openWork(w.id);
                  if (!isOpen) noteOpened(w.id); // opened in place on phones (Sana remembers it)
                  setOpened(isOpen ? null : w.id);
                }}
                onMouseEnter={() => fine && setHover(w.id)}
                onFocus={() => fine && setHover(w.id)}
                aria-expanded={fine ? undefined : isOpen}
                aria-label={fine ? `${s.work.viewerFor}${tx.title}` : undefined}
              >
                <span className="wnum num" aria-hidden="true">{pad(n)}</span>
                <span className="wmain">
                  <span className="wname" data-name>{tx.title}</span>
                  {fine && <span className="wdesc">{tx.desc}</span>}
                </span>
                <span className="wtype">{tx.label}</span>
              </button>
              {!fine && isOpen && <Opened work={w} onCase={() => openCase(w.id)} onViewer={() => openWork(w.id)} />}
            </li>
          );
        })}
      </ol>

      {fine && (
        <div
          ref={pic}
          className={"w-pic" + (hovered ? " on" : "")}
          aria-hidden="true"
        >
          {hovered && <PicOf work={hovered} />}
        </div>
      )}
      <p className="sr-only">{s.work.scene}</p>
    </section>
  );
}

/** The picture of a work; Sanadak (no picture yet) shows its three numbers in large type instead. */
function PicOf({ work: w }: { work: Work }) {
  const cover = coverMedia(w);
  if (cover) return <WorkImage key={w.id} media={cover} alt="" sizes="360px" eager />;
  return <SanadakNumbers work={w} />;
}

function SanadakNumbers({ work: w }: { work: Work }) {
  const { s } = useLang();
  const short = (v: string) => v.replace(/,000$/, "K");
  const [weeks, budget, risks] = w.metrics;
  return (
    <p className="w-nums">
      <span className="num">{weeks}</span> {s.work.cover.weeks} · <span className="num">{short(budget)}</span> {s.work.cover.sar} · <span className="num">{risks}</span> {s.work.cover.risks}
    </p>
  );
}

/** Phone: the row opened in place. */
function Opened({ work: w, onCase, onViewer }: { work: Work; onCase: () => void; onViewer: () => void }) {
  const { s } = useLang();
  const tx = s.works[w.id as keyof typeof s.works];
  const cover = coverMedia(w);
  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  return (
    <div className="wopen">
      <div className="wopen-pic">{cover ? <WorkImage media={cover} alt={(tx.media as Record<string, { alt: string }>)[cover.file]?.alt ?? tx.title} sizes="100vw" /> : <SanadakCover work={w} />}</div>
      <p>{tx.desc}</p>
      <p className="wopen-links">
        {w.url ? (
          <a className="tl gold" href={w.url} target="_blank" rel="noopener noreferrer">{s.work.openWork}</a>
        ) : (
          <button type="button" className="tl gold" onClick={stop(onViewer)}>{s.work.openWork}</button>
        )}
        {w.caseStudy && (
          <>
            {" · "}
            <button type="button" className="tl" onClick={stop(onCase)}>{s.work.caseStudy}</button>
          </>
        )}
      </p>
    </div>
  );
}

/** Text cover (prototype's .sanad) until public/work/sanadak.png exists: weeks, budget, risks. Used by the viewer. */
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
