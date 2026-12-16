// Sana's living icon: a glowing petal, teal with a gold heart, over a soft teal halo. The flash is Sana's alone on
// this site.
//   calm      → the halo breathes slowly (every 3 s); the heart stays still
//   thinking  → the heart flickers quickly and the petal sways a little (the 300–600 ms before an answer)
//   answering → the heart shines once; the answer's text gets a sweep of light (.flash in index.css)
// A beacon petal (her place in the hero, her spark) also flashes with the others (src/lib/flash.ts): the heart swells,
// the halo glows and a thin ray of light shines out of it. The ray is ~40 px whatever the petal's size.
// At 20 px and below the thin shine on the right edge is left out, so the petal stays clear. With reduced motion
// the petal stays still and there is no sweep (global rule in index.css).

import { useEffect, useId, useRef, useState } from "react";
import { flashEl, type FlashKind } from "../lib/flash";

export type PetalState = "calm" | "thinking" | "answering";

const EDGE = "M0,-34 C17,-20 19,6 0,28";

export function Petal({ state = "calm", size = 20, beacon = false }: { state?: PetalState; size?: number; beacon?: boolean }) {
  const id = "pt" + useId().replace(/\W/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const unit = 80 / size; // viewBox units per screen pixel

  useEffect(() => {
    if (!beacon) return;
    const on = (e: Event) => flashEl(ref.current, (e as CustomEvent<FlashKind>).detail);
    addEventListener("sana-flash", on);
    return () => removeEventListener("sana-flash", on);
  }, [beacon]);

  return (
    <svg ref={ref} className={`petal ${state}`} viewBox="-40 -40 80 80" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} cx="0" cy="0" r="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#00B3A4" stopOpacity="1" />
          <stop offset="1" stopColor="#00B3A4" stopOpacity="0" />
        </radialGradient>
        {beacon && (
          <linearGradient id={`${id}r`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#7fe6dc" />
            <stop offset="1" stopColor="#00B3A4" stopOpacity="0" />
          </linearGradient>
        )}
      </defs>
      <g className="pt-fx-halo">
        <circle className="pt-halo" r="40" fill={`url(#${id})`} />
      </g>
      {beacon && (
        <g transform="translate(0,-6) rotate(-62)">
          <rect className="pt-ray" x="0" y={-0.75 * unit} width={40 * unit} height={1.5 * unit} rx={0.75 * unit} fill={`url(#${id}r)`} />
        </g>
      )}
      <g className="pt-body">
        <path d={`${EDGE} C-19,6 -17,-20 0,-34Z`} fill="#00B3A4" />
        {size > 20 && <path d={EDGE} fill="none" stroke="#9fe9e1" strokeWidth="1.5" strokeOpacity="0.7" strokeLinecap="round" />}
      </g>
      <g className="pt-fx-heart">
        <circle className="pt-heart" cy="4" r="6" fill="#E2B04A" />
      </g>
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
