// Hand-drawn icon set: built only from chart and code primitives (bars, dots, lines, brackets, the BPMN diamond).
// One 24px grid, one 1.5 stroke, round caps. No icon library.

import type { SVGProps } from "react";

const P = {
  query: <><path d="M4 7l4 4-4 4" /><path d="M11 16h9" /><circle cx="19" cy="7" r="1" /></>,
  bars: <><path d="M3 20h18" /><path d="M6 20v-6" /><path d="M11 20V8" /><path d="M16 20v-9" /><path d="M20 20V5" /></>,
  inspect: <><path d="M4 9V5h4" /><path d="M16 5h4v4" /><path d="M20 15v4h-4" /><path d="M8 19H4v-4" /><circle cx="12" cy="12" r="2.2" /></>,
  code: <><path d="M8 7l-5 5 5 5" /><path d="M16 7l5 5-5 5" /><path d="M13.5 5l-3 14" /></>,
  diamond: <><path d="M12 3l9 9-9 9-9-9z" /><path d="M12 8.5v7M8.5 12h7" /></>,
  sun: <><circle cx="12" cy="12" r="3.5" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <circle key={a} cx={12 + 7.5 * Math.cos((a * Math.PI) / 180)} cy={12 + 7.5 * Math.sin((a * Math.PI) / 180)} r=".6" />)}</>,
  moon: <><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" /><circle cx="17" cy="6" r=".8" /></>,
  download: <><path d="M12 4v11" /><path d="M7.5 10.5L12 15l4.5-4.5" /><path d="M4 16v4h16v-4" /></>,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="1.5" /><path d="M3.5 6.5l8.5 6.5 8.5-6.5" /></>,
  linkedin: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M8 10.5V17" /><circle cx="8" cy="7.5" r=".6" /><path d="M12 17v-6.5M12 13.5a2.5 2.5 0 0 1 5 0V17" /></>,
  x: <><path d="M5 4l14 16" /><path d="M19 4L5 20" /><path d="M4 4h4l12 16h-4z" strokeWidth=".9" /></>,
  external: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v6H4V6h6" /></>,
  close: <><path d="M6 6l12 12M18 6L6 18" /></>,
  zoom: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L20 20" /><path d="M10.5 8v5M8 10.5h5" /></>,
  filter: <><path d="M4 6h16" /><path d="M7 11h10" /><path d="M10 16h4" /><circle cx="12" cy="20" r=".8" /></>,
  sort: <><path d="M4 18h3M4 13h7M4 8h11" /><path d="M18 5v14" /><path d="M15.5 16.5L18 19l2.5-2.5" /></>,
  pivot: <><rect x="3.5" y="3.5" width="17" height="17" rx="1.5" /><path d="M3.5 9h17M9 3.5v17" /><path d="M13 14h4M15 12v4" /></>,
  render: <><rect x="3" y="4.5" width="18" height="15" rx="1.5" /><path d="M5.5 16l4-4.5 3 3 2.5-2.5 3.5 4" /><circle cx="16.5" cy="8.5" r="1" /></>,
  source: <><path d="M9 4H7.5A1.5 1.5 0 0 0 6 5.5v4L4 12l2 2.5v4A1.5 1.5 0 0 0 7.5 20H9" /><path d="M15 4h1.5A1.5 1.5 0 0 1 18 5.5v4l2 2.5-2 2.5v4a1.5 1.5 0 0 1-1.5 1.5H15" /></>,
  data: <><rect x="3.5" y="4" width="17" height="16" rx="1.5" /><path d="M3.5 9h17M3.5 14.5h17M10 4v16" /></>,
  scatter: <><path d="M4 4v16h16" /><circle cx="8" cy="15" r="1" /><circle cx="11" cy="12" r="1" /><circle cx="10" cy="16" r="1" /><circle cx="18" cy="6" r="1.6" /></>,
  spark: <><path d="M3 17l4-5 3.5 3 4.5-8 3 4 3-2" /><circle cx="15" cy="7" r=".8" /></>,
  shield: <><path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z" /><path d="M8.5 12.5l2.5 2.5 4.5-5" /></>,
  agent: <><circle cx="6" cy="17" r="2" /><circle cx="18" cy="17" r="2" /><circle cx="12" cy="6" r="2.5" /><path d="M7.3 15.4L10.6 8M16.7 15.4L13.4 8M8 17h8" /></>,
  chevron: <><path d="M9 6l6 6-6 6" /></>,
  skip: <><path d="M6 6l6 6-6 6" /><path d="M12 6l6 6-6 6" /></>,
  badge: <><circle cx="12" cy="9.5" r="5.5" /><path d="M9 14.5L8 21l4-2 4 2-1-6.5" /><path d="M10 9.5l1.5 1.5 2.5-3" /></>,
  minus: <><path d="M6 12h12" /></>,
  plus: <><path d="M12 6v12M6 12h12" /></>,
  heat: <><rect x="3.5" y="3.5" width="17" height="17" rx="1.5" /><path d="M3.5 9.17h17M3.5 14.83h17M9.17 3.5v17M14.83 3.5v17" /><rect x="15.8" y="4.5" width="3.7" height="3.7" fill="currentColor" stroke="none" /></>,
  arrowUp: <><path d="M12 19V5" /><path d="M6.5 10.5L12 5l5.5 5.5" /></>,
} as const;

export type IconName = keyof typeof P;

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {P[name]}
    </svg>
  );
}

export const ICON_NAMES = Object.keys(P) as IconName[];
