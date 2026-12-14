// «الصفحة تكتب نفسها» — the opening, as static HTML generated at build time from src/data and injected into
// index.html by a Vite plugin (see vite.config.ts). It paints before any JavaScript runs; the typing, the morph
// into the real title, and the count-up are pure CSS (see .intro in index.css), so the first paint is never
// blocked by the bundle. Bilingual text is carried in data-ar / data-en and swapped by src/lib/i18n.tsx.

import type { Bi } from "../agent/knowledge";
import { CV_HREF, INTRO_STATS, PROFILE, TAGLINE_HIGHLIGHT } from "../data/profile";
import { UI } from "../data/ui";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A text node that follows the page language: Arabic by default, swapped to English when needed. */
const bi = (b: Bi) => `<span data-ar="${esc(b.ar)}" data-en="${esc(b.en)}">${esc(b.ar)}</span>`;

const svg = (paths: string, size = 20, extra = "") =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${paths}</svg>`;
const ICON_BARS = svg('<path d="M3 20h18"/><path d="M6 20v-6"/><path d="M11 20V8"/><path d="M16 20v-9"/><path d="M20 20V5"/>');
const ICON_DOWNLOAD = svg('<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M4 16v4h16v-4"/>');
const ICON_SKIP = svg('<path d="M6 6l6 6-6 6"/><path d="M12 6l6 6-6 6"/>', 14, 'class="rtl:-scale-x-100"');

/** PROFILE.tagline split around TAGLINE_HIGHLIGHT (per language), the highlight in gold. */
function taglineWithHighlight() {
  const part = (lang: "ar" | "en") => {
    const text = PROFILE.tagline[lang];
    const i = text.indexOf(TAGLINE_HIGHLIGHT[lang]);
    return i < 0 ? [text, "", ""] : [text.slice(0, i), TAGLINE_HIGHLIGHT[lang], text.slice(i + TAGLINE_HIGHLIGHT[lang].length)];
  };
  const [ar, en] = [part("ar"), part("en")];
  const seg = (k: number) => ({ ar: ar[k], en: en[k] });
  return `${bi(seg(0))}<span class="text-accent">${bi(seg(1))}</span>${bi(seg(2))}`;
}

function stat(s: (typeof INTRO_STATS)[number]) {
  const whole = Math.floor(s.value);
  const frac = s.decimals ? Math.round((s.value - whole) * 10 ** s.decimals) : 0;
  const final = s.decimals ? s.value.toFixed(s.decimals) : String(s.value);
  return `
      <div class="bg-surface p-4 md:p-5">
        <dt class="text-sm text-muted">${bi(s.label)}</dt>
        <dd class="num mt-1 text-3xl font-semibold text-data md:text-4xl">
          <span class="sr-only">${final}</span><span class="count${s.decimals ? " dec" : ""}" style="--to:${whole};--to-f:${frac}" aria-hidden="true"></span>
        </dd>
      </div>`;
}

export function heroShellHtml(): string {
  return `
<div class="mx-auto max-w-6xl px-4 pt-14 md:px-8">
  <header id="top" class="intro relative pt-10 pb-6 md:pt-20 md:pb-10">
    <p class="mono mb-6 flex items-center gap-2 text-xs text-muted" dir="ltr">
      <span class="inline-block size-2 rounded-full bg-teal" aria-hidden="true"></span>
      ~/raghd/index.html <span class="text-line-strong">—</span>
      <span class="text-data"><span class="intro-rendering">rendering…</span><span class="intro-rendered">rendered</span></span>
    </p>

    <h1 class="intro-stack">
      <code class="intro-code mono text-2xl md:text-4xl" dir="ltr" aria-hidden="true"><span class="text-data">&lt;h1&gt;</span>${bi(PROFILE.name)}<span class="text-data">&lt;/h1&gt;</span></code>
      <span class="intro-final block text-5xl leading-tight font-bold tracking-tight md:text-7xl">${bi(PROFILE.name)}</span>
    </h1>

    <p class="intro-stack mt-4 max-w-3xl text-xl leading-relaxed md:text-3xl">
      <code class="intro-code intro-code-2 mono text-base md:text-xl" dir="ltr" aria-hidden="true"><span class="text-data">&lt;p&gt;</span>${bi(PROFILE.tagline)}</code>
      <span class="intro-final block font-medium">${taglineWithHighlight()}</span>
    </p>

    <p class="intro-late mt-3 text-lg text-data md:text-xl">${bi(PROFILE.subtagline)}</p>
    <p class="intro-late mono mt-4 text-xs text-muted">${bi(PROFILE.major)} · GPA <span class="num">${esc(PROFILE.gpa)}</span></p>

    <dl class="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">${INTRO_STATS.map(stat).join("")}
    </dl>

    <div class="mt-8 flex flex-wrap gap-3">
      <a href="#work" class="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 font-semibold text-ink transition hover:brightness-110">${ICON_BARS} ${bi(UI.viewWork)}</a>
      <a href="${CV_HREF}" download class="inline-flex items-center gap-2 rounded-lg border border-line-strong px-5 py-2.5 font-medium transition hover:border-data hover:text-data">${ICON_DOWNLOAD} ${bi(UI.downloadCv)}</a>
    </div>

    <button type="button" class="intro-skip mono absolute right-0 top-8 inline-flex items-center gap-1 rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-text md:top-16"
      onclick="document.documentElement.classList.add('intro-done')">${bi(UI.skipIntro)} ${ICON_SKIP}</button>
  </header>
</div>`;
}
