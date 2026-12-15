// Sana's living icon: a glowing petal, teal with a gold heart, over a soft teal halo. The flash is Sana's alone on
// this site.
//   calm      → the halo breathes slowly (every 3 s); the heart stays still
//   thinking  → the heart flickers quickly and the petal sways a little (the 300–600 ms before an answer)
//   answering → the heart shines once; the answer's text gets a sweep of light (.flash in index.css)
// At 20 px and below the thin shine on the right edge is left out, so the petal stays clear. With reduced motion
// the petal stays still and there is no sweep (global rule in index.css).

import { useEffect, useId, useState } from "react";

export type PetalState = "calm" | "thinking" | "answering";

const EDGE = "M0,-34 C17,-20 19,6 0,28";

export function Petal({ state = "calm", size = 20 }: { state?: PetalState; size?: number }) {
  const halo = "pt" + useId().replace(/\W/g, "");
  return (
    <svg className={`petal ${state}`} viewBox="-40 -40 80 80" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={halo} cx="0" cy="0" r="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#00B3A4" stopOpacity="0.45" />
          <stop offset="1" stopColor="#00B3A4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="pt-halo" r="40" fill={`url(#${halo})`} />
      <g className="pt-body">
        <path d={`${EDGE} C-19,6 -17,-20 0,-34Z`} fill="#00B3A4" />
        {size > 20 && <path d={EDGE} fill="none" stroke="#9fe9e1" strokeWidth="1.5" strokeOpacity="0.7" strokeLinecap="round" />}
      </g>
      <circle className="pt-heart" cy="4" r="6" fill="#E2B04A" />
    </svg>
  );
}

/** Sana's state from the conversation: thinking before an answer, then answering for 0.8 s, then calm. */
export function useSanaState() {
  const [state, setState] = useState<PetalState>("calm");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      const d = (e as CustomEvent<PetalState>).detail;
      setState(d);
      clearTimeout(t);
      if (d === "answering") t = setTimeout(() => setState("calm"), 800);
    };
    addEventListener("sana-state", on);
    return () => {
      removeEventListener("sana-state", on);
      clearTimeout(t);
    };
  }, []);
  return state;
}
