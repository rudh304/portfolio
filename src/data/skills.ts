// Skills orbit: three rings. Only skills that exist in src/agent/knowledge.ts (SKILLS or BEYOND) — every chip
// names its source id, and a check below fails the build if one doesn't exist. Labels in src/i18n (skills.chips).

import { BEYOND, SKILLS } from "../agent/knowledge";

export type ChipKey =
  | "powerbi" | "excel" | "powerquery" | "dax" | "dataviz"
  | "requirements" | "uml" | "bpmn" | "database" | "risk" | "security"
  | "html" | "css" | "javascript" | "ui" | "ux" | "writing" | "prompting";

export interface Ring {
  group: "analysis" | "systems" | "web";
  r: number; // radius as a share of the orbit
  t: number; // seconds per turn
  hue: string;
  chips: { key: ChipKey; source: string }[]; // source = SKILLS id or BEYOND id
}

export const RINGS: Ring[] = [
  {
    group: "analysis",
    r: 0.36,
    t: 60,
    hue: "#E2B04A",
    chips: [
      { key: "powerbi", source: "powerbi" },
      { key: "excel", source: "excel" },
      { key: "powerquery", source: "powerquery" },
      { key: "dax", source: "dax" },
      { key: "dataviz", source: "dataviz" },
    ],
  },
  {
    group: "systems",
    r: 0.6,
    t: 90,
    hue: "#D9578A",
    chips: [
      { key: "requirements", source: "requirements" },
      { key: "uml", source: "uml" },
      { key: "bpmn", source: "bpmn" },
      { key: "database", source: "database" },
      { key: "risk", source: "risk" },
      { key: "security", source: "security" },
    ],
  },
  {
    group: "web",
    r: 0.86,
    t: 130,
    hue: "#00B3A4",
    chips: [
      { key: "html", source: "web" },
      { key: "css", source: "web" },
      { key: "javascript", source: "web" },
      { key: "ui", source: "uiux" },
      { key: "ux", source: "uiux" },
      { key: "writing", source: "writing" },
      { key: "prompting", source: "prompting" },
    ],
  },
];

// Every chip must point at a real skill.
const known = new Set([...SKILLS.map((s) => s.id), ...BEYOND.map((b) => b.id)]);
for (const ring of RINGS) for (const c of ring.chips) if (!known.has(c.source)) throw new Error(`Skill "${c.source}" is not in knowledge.ts`);
