// The page's own scrolling (the bars, Sana's commands and tasks, the tour, a link opened with a hash). One job at a
// time, in requestAnimationFrame: it starts on the next frame, eases toward a target it measures again on every
// frame (so fonts or pictures settling above it don't leave it short), then holds the place a moment longer for the
// same reason. While it runs, the active section can be pinned to where it is going, so the bars don't flicker on
// the way. Any scrolling the visitor starts (wheel, touch, keys, the scrollbar) stops it at once.

type Job = { getY: () => number; from: number; t0: number; dur: number; pin: string | null; raf: number; arrived: number };

let job: Job | null = null;
const ended = new Set<() => void>();
const SETTLE = 350; // ms of holding the place after arriving

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const maxY = () => document.documentElement.scrollHeight - innerHeight;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const jump = (y: number) => window.scrollTo({ top: y, behavior: "instant" });

/** A page position (in document pixels) from an element's layout, ignoring transforms such as entrance animations. */
export function docTop(el: HTMLElement): number {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

/** The bottom of the top bar (with its progress line on computers). */
export const barBottom = () => document.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 72;

/** The section the page is heading to, while it scrolls there itself. */
export const pinnedScene = () => job?.pin ?? null;
export const scrolling = () => job !== null;
/** Called whenever a job ends (arrived or stopped). */
export function onScrollEnd(fn: () => void) {
  ended.add(fn);
  return () => ended.delete(fn);
}

function finish() {
  if (!job) return;
  cancelAnimationFrame(job.raf);
  job = null;
  ended.forEach((f) => f());
}

/** Stops the page's own scrolling where it is. */
export const stopScroll = finish;

/** Scrolls to the position `getY` gives (measured again each frame); `pin` keeps that section active meanwhile.
 * `instant`: no easing, only the holding (a link opened at a place). */
export function scrollToY(getY: () => number, pin: string | null = null, instant = false) {
  finish();
  const from = scrollY;
  const dist = Math.abs(getY() - from);
  const dur = instant || reducedMotion() ? 0 : Math.min(750, 260 + dist * 0.12);
  const j: Job = { getY, from, t0: performance.now(), dur, pin, raf: 0, arrived: 0 };
  job = j;
  const frame = (now: number) => {
    if (job !== j) return;
    const target = Math.max(0, Math.min(maxY(), j.getY()));
    const p = j.dur ? Math.min(1, (now - j.t0) / j.dur) : 1;
    const y = p < 1 ? j.from + (target - j.from) * ease(p) : target;
    if (Math.abs(scrollY - y) > 0.5) jump(y);
    if (p >= 1) {
      j.arrived ||= now;
      if (now - j.arrived > SETTLE) return finish();
    }
    j.raf = requestAnimationFrame(frame);
  };
  if (!j.dur) jump(Math.max(0, Math.min(maxY(), getY())));
  j.raf = requestAnimationFrame(frame);
}

// The visitor takes over: wheel, touch, scrolling keys (outside text fields), a press on the scrollbar.
if (typeof window !== "undefined") {
  const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "];
  const opts = { passive: true, capture: true } as const;
  const user = () => job && finish();
  addEventListener("wheel", user, opts);
  addEventListener("touchstart", (e) => !(e.target as Element)?.closest?.(".bottom-nav") && user(), opts);
  addEventListener(
    "keydown",
    (e) => KEYS.includes(e.key) && !(e.target as Element)?.closest?.("input, textarea, [contenteditable]") && user(),
    opts,
  );
  addEventListener("mousedown", (e) => e.clientX >= document.documentElement.clientWidth && user(), opts);
}
