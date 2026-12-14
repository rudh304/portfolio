// The logo (public/brand/logo-rose-on-*.svg) inlined so each petal can animate. No visible text or tooltip
// accompanies it. On the first load of a session the petals open one after another (gold last, under 1 s);
// no motion with prefers-reduced-motion.

import { useState, type CSSProperties } from "react";
import { readStore, writeStore } from "../lib/storage";

// [path, fill on dark, fill on light] — the gold petal is the one with #E2B04A in both themes.
const PETALS: [string, string, string][] = [
  ["M0.06 -4.50 L0.38 -27.00 A27 27 0 0 1 13.17 -23.57 L2.20 -3.93 A4.5 4.5 0 0 0 0.06 -4.50 Z", "#BC5377", "#A8516F"],
  ["M2.30 -3.87 L15.87 -26.63 A31 31 0 0 1 26.63 -15.87 L3.87 -2.30 A4.5 4.5 0 0 0 2.30 -3.87 Z", "#D9658C", "#8E2C4F"],
  ["M3.93 -2.20 L20.95 -11.71 A24 24 0 0 1 24.00 -0.34 L4.50 -0.06 A4.5 4.5 0 0 0 3.93 -2.20 Z", "#A64667", "#BC6C88"],
  ["M4.50 0.06 L29.00 0.40 A29 29 0 0 1 25.31 14.15 L3.93 2.20 A4.5 4.5 0 0 0 4.50 0.06 Z", "#CA5C82", "#9B3E5F"],
  ["M3.87 2.30 L18.90 11.26 A22 22 0 0 1 11.26 18.90 L2.30 3.87 A4.5 4.5 0 0 0 3.87 2.30 Z", "#973E5D", "#C97E98"],
  ["M2.20 3.93 L12.68 22.70 A26 26 0 0 1 0.36 26.00 L0.06 4.50 A4.5 4.5 0 0 0 2.20 3.93 Z", "#B44F72", "#AF5A77"],
  ["M-0.06 4.50 L-0.28 20.00 A20 20 0 0 1 -9.76 17.46 L-2.20 3.93 A4.5 4.5 0 0 0 -0.06 4.50 Z", "#893552", "#D691A8"],
  ["M-2.30 3.87 L-12.29 20.62 A24 24 0 0 1 -20.62 12.29 L-3.87 2.30 A4.5 4.5 0 0 0 -2.30 3.87 Z", "#A64667", "#BC6C88"],
  ["M-3.93 2.20 L-15.71 8.78 A18 18 0 0 1 -18.00 0.25 L-4.50 0.06 A4.5 4.5 0 0 0 -3.93 2.20 Z", "#7A2C48", "#E3A3B8"],
  ["M-4.50 -0.06 L-35.00 -0.49 A35 35 0 0 1 -30.55 -17.08 L-3.93 -2.20 A4.5 4.5 0 0 0 -4.50 -0.06 Z", "#E2B04A", "#E2B04A"],
  ["M-3.87 -2.30 L-18.04 -10.75 A21 21 0 0 1 -10.75 -18.04 L-2.30 -3.87 A4.5 4.5 0 0 0 -3.87 -2.30 Z", "#903958", "#CF88A0"],
  ["M-2.20 -3.93 L-12.20 -21.82 A25 25 0 0 1 -0.35 -25.00 L-0.06 -4.50 A4.5 4.5 0 0 0 -2.20 -3.93 Z", "#AD4B6D", "#B5637F"],
];

const GOLD = PETALS.findIndex(([, dark]) => dark === "#E2B04A");
// Bloom order: clockwise from the top, gold held back to open last.
const ORDER = [...PETALS.keys()].filter((i) => i !== GOLD).concat(GOLD);
const STEP_MS = 55;
const BLOOM_KEY = "logo-bloomed";

export function Logo({ size = 28, bloom = false }: { size?: number; bloom?: boolean }) {
  // Bloom once per session (the header logo only).
  const [animate] = useState(() => {
    if (!bloom || readStore("session", BLOOM_KEY)) return false;
    writeStore("session", BLOOM_KEY, "1");
    return true;
  });

  return (
    <svg viewBox="-38 -38 76 76" width={size} height={size} aria-hidden="true" focusable="false" className={`rose ${animate ? "rose-bloom" : ""}`}>
      {PETALS.map(([d, dark, light], i) => (
        <path key={i} d={d} style={{ "--pd": dark, "--pl": light, "--delay": `${ORDER.indexOf(i) * STEP_MS}ms` } as CSSProperties} />
      ))}
    </svg>
  );
}
