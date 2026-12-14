// «الصفحة تكتب نفسها»: a few lines of code type out, turn into the real title, then the numbers count up.
// Under 2.5 s, skippable, played once per session, and skipped entirely with prefers-reduced-motion.

import { useEffect, useState } from "react";
import { CV_HREF, INTRO_STATS, PROFILE } from "../data/profile";
import { UI } from "../data/ui";
import { fmt, useLang } from "../lib/i18n";
import { easeOut, prefersReducedMotion, useProgress } from "../lib/motion";
import { usePage } from "../lib/page";
import { Icon } from "./icons/Icon";

type Stage = "type" | "built" | "done";

const TYPE_MS = 900;
const PAUSE_MS = 200;
const COUNT_MS = 900;
const SEEN_KEY = "intro-seen";

function initialStage(): Stage {
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return "done";
  } catch {
    /* storage blocked: play the intro */
  }
  return prefersReducedMotion() ? "done" : "type";
}

export function Intro() {
  const { t } = useLang();
  const { scrollTo } = usePage();
  const [stage, setStage] = useState<Stage>(initialStage);

  const name = t(PROFILE.name);
  const tagline = t(PROFILE.tagline);
  const typed = useProgress(stage === "type" ? true : "done", TYPE_MS);
  const counted = useProgress(stage === "type" ? false : stage === "built" ? true : "done", COUNT_MS);

  useEffect(() => {
    if (stage === "type" && typed >= 1) {
      const id = setTimeout(() => setStage("built"), PAUSE_MS);
      return () => clearTimeout(id);
    }
    if (stage === "built" && counted >= 1) setStage("done");
    if (stage === "done") {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* ignore */
      }
    }
  }, [stage, typed, counted]);

  // Typing: the name line first, then the tagline line.
  const total = name.length + tagline.length;
  const chars = Math.round(typed * total);
  const nameTyped = name.slice(0, chars);
  const tagTyped = tagline.slice(0, Math.max(0, chars - name.length));
  const coding = stage === "type";

  return (
    <header id="top" className="relative pt-10 pb-6 md:pt-20 md:pb-10">
      <p className="mono mb-6 flex items-center gap-2 text-xs text-muted" dir="ltr">
        <span className="inline-block size-2 rounded-full bg-teal" aria-hidden="true" />
        raghd.sa/index.html
        <span className="text-line-strong">—</span>
        <span className="text-data">{coding ? "rendering…" : "rendered"}</span>
      </p>

      <h1 className="min-h-[3.5rem] md:min-h-[5.5rem]" aria-label={name}>
        {coding ? (
          <code className="mono inline-block text-2xl md:text-4xl" dir="ltr" aria-hidden="true">
            <span className="text-data">&lt;h1&gt;</span>
            {nameTyped}
            {chars < name.length && <Caret />}
            {chars >= name.length && <span className="text-data">&lt;/h1&gt;</span>}
          </code>
        ) : (
          <span className="intro-in block text-5xl leading-tight font-bold tracking-tight md:text-7xl">{name}</span>
        )}
      </h1>

      <p className="mt-3 min-h-[2.25rem] text-xl md:text-3xl" aria-label={tagline}>
        {coding ? (
          <code className="mono inline-block text-base md:text-xl" dir="ltr" aria-hidden="true">
            {chars > name.length && (
              <>
                <span className="text-data">&lt;p&gt;</span>
                {tagTyped}
                <Caret />
              </>
            )}
          </code>
        ) : (
          <span className="intro-in block font-medium text-accent">{tagline}</span>
        )}
      </p>

      <p className={`mt-4 text-muted transition-opacity duration-500 ${coding ? "opacity-0" : "opacity-100"}`}>
        {t(PROFILE.major)} · {t(PROFILE.university)}
      </p>

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        {INTRO_STATS.map((s) => (
          <div key={s.label.en} className="bg-surface p-4 md:p-5">
            <dt className="text-sm text-muted">{t(s.label)}</dt>
            <dd className="num mt-1 text-3xl font-semibold text-data md:text-4xl">
              {fmt(s.value * easeOut(counted), s.decimals ?? 0)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href="#work"
          onClick={(e) => {
            e.preventDefault();
            scrollTo("work");
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 font-semibold text-ink transition hover:brightness-110"
        >
          <Icon name="bars" /> {t(UI.viewWork)}
        </a>
        <a
          href={CV_HREF}
          download
          className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-5 py-2.5 font-medium transition hover:border-data hover:text-data"
        >
          <Icon name="download" /> {t(UI.downloadCv)}
        </a>
      </div>

      {stage !== "done" && (
        <button
          onClick={() => setStage("done")}
          className="mono absolute end-0 top-8 inline-flex items-center gap-1 rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-text md:top-16"
        >
          {t(UI.skipIntro)} <Icon name="skip" size={14} className="rtl:-scale-x-100" />
        </button>
      )}
    </header>
  );
}

function Caret() {
  return <span className="caret ms-0.5 inline-block h-[1em] w-[0.5ch] translate-y-[0.15em] bg-gold" aria-hidden="true" />;
}
