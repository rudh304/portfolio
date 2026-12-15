// The works shown on the page: data only (files, numbers, colours, links).
// Names, categories and skills come from PROJECTS in src/agent/knowledge.ts; every visible text
// (card title, label, description, build notes, metric labels, image tabs and alt text) lives in
// src/i18n/ar.ts and en.ts under works["<id>"].
// To add a work: add it to PROJECTS in knowledge.ts, its data to META below, and its texts to both i18n files.

import { BEYOND, PROJECTS, type Project } from "../agent/knowledge";

export { BEYOND };

/** One image of a work. `file` is the base name in public/work/ (WebP copies live in public/work/webp/). */
export interface Media {
  file: string;
  ext: "png" | "jpg" | "jpeg" | "webp";
  w: number; // intrinsic size of the largest WebP, for layout without shift
  h: number;
  ready: boolean; // false → a cover designed from text is shown instead
  webp?: boolean; // false → no WebP copies yet (npm run images not run): the original file is served
}

export interface WorkMeta {
  tools: string[];
  metrics: string[]; // values of the "Data" view, labels in i18n works[id].metrics (same order)
  hue: string; // card colour (from the prototype)
  colors: [string, string]; // the work's own world: [deep, accent], used by the viewer
  cover: string | null; // image file shown on the card (null → text cover)
  url?: string; // external link of the live work
  caseStudy?: boolean; // has a case study (texts in i18n cases[id])
  media: Media[]; // viewer pages (tabs and alt text in i18n works[id].media[file])
}

export type Work = Project & WorkMeta;

const GOLD = "#E2B04A";
const TEAL = "#00B3A4";
const ROSE = "#D9578A";

// Image files present at build time (injected by vite.config.ts). Outside Vite (scripts) nothing is detected.
declare const __WORK_FILES__: string[] | undefined;
const WORK_FILES = new Set(typeof __WORK_FILES__ !== "undefined" ? __WORK_FILES__ : []);

const img = (file: string, ext: Media["ext"], w: number, h: number): Media => ({ file, ext, w, h, ready: true });
const shot = (file: string) => img(file, "png", 1440, 900);
const aiPage = (n: string, slug: string) => img(`ai-journey-${n}-${slug}`, "png", 1920, 1100);
const jarirPage = (n: string, slug: string) => img(`jarir-${n}-${slug}`, "png", 1076, 1521);

/**
 * Optional image. Until public/work/<file>.png|jpg|webp exists, the card shows a cover designed from text;
 * once the file is added it appears automatically (WebP copies are used when npm run images has run).
 */
const optional = (file: string): Media => {
  const ext = (["png", "jpg", "jpeg", "webp"] as const).find((e) => WORK_FILES.has(`${file}.${e}`));
  return { file, ext: ext ?? "png", w: 1440, h: 900, ready: !!ext, webp: WORK_FILES.has(`webp/${file}-960.webp`) };
};

const sanadakCover = optional("sanadak");

const META: Record<string, WorkMeta> = {
  "ai-journey": {
    tools: ["Power BI"],
    metrics: ["850", "29", "299", "2023", "431", "186", "397", "2T", "$51M"],
    hue: TEAL,
    colors: ["#1B2A4A", "#00B3A4"],
    cover: "ai-journey-01-overview",
    media: [
      aiPage("01", "overview"),
      aiPage("02", "timeline"),
      aiPage("03", "countries"),
      aiPage("04", "organizations"),
      aiPage("05", "domains"),
      aiPage("06", "model-size"),
      aiPage("07", "compute"),
      aiPage("08", "open-closed"),
      aiPage("09", "insights"),
    ],
  },
  "taif-rose": {
    tools: ["Excel", "Power Query", "DAX", "Power BI"],
    metrics: ["411,730", "244,871", "59.5%", "820", "4.1/5", "43%", "84,405", "52%", "39%"],
    hue: ROSE,
    colors: ["#7A1E3A", "#F3D7DE"],
    cover: "taif-rose-01-performance",
    caseStudy: true,
    media: [img("taif-rose-01-performance", "jpg", 1456, 818), img("taif-rose-02-farms", "jpg", 1456, 818)],
  },
  bosla: {
    tools: ["HTML", "CSS", "JavaScript"],
    metrics: ["2"],
    hue: GOLD,
    colors: ["#14213D", "#E2B04A"],
    cover: "bosla",
    url: "https://bosla.raghdalmrshdi.com",
    media: [shot("bosla")],
  },
  "under-the-light": {
    tools: ["HTML", "CSS", "JavaScript"],
    metrics: ["21", "4"],
    hue: ROSE,
    colors: ["#8E1B2B", "#E2B04A"],
    cover: "under-the-light",
    url: "https://under-the-light.raghdalmrshdi.com",
    media: [shot("under-the-light")],
  },
  "bi-order": {
    tools: ["HTML", "CSS", "JavaScript"],
    metrics: ["6", "3"],
    hue: GOLD,
    colors: ["#6F4E37", "#EFE3CF"],
    cover: "bi-order",
    url: "https://bi-order.raghdalmrshdi.com",
    media: [shot("bi-order")],
  },
  "rasin-night": {
    tools: ["HTML", "CSS", "JavaScript"],
    metrics: ["7", "75"],
    hue: TEAL,
    colors: ["#101B3A", "#F2C84B"],
    cover: "rasin-night",
    url: "https://rasin-night.raghdalmrshdi.com",
    media: [shot("rasin-night")],
  },
  "rasin-center": {
    tools: ["ECC-2:2024", "ISO/IEC 27001:2022", "NIST SP 800-53", "Excel"],
    metrics: ["3", "54", "5", "144", "46", "9", "14.6 → 6.0", "59%"],
    hue: ROSE,
    colors: ["#1F3B4D", "#E0682C"],
    cover: "rasin-risk-01-register",
    url: "https://rasin.raghdalmrshdi.com",
    caseStudy: true,
    media: [img("rasin-risk-01-register", "png", 1426, 1081), img("rasin-risk-02-heatmap", "png", 1627, 1099), img("rasin-risk-03-summary", "png", 1299, 1103)],
  },
  "jarir-loyalty": {
    tools: ["BPMN", "UML", "ERD"],
    metrics: ["72", "9", "3"],
    hue: GOLD,
    colors: ["#6E2346", "#F2E3C6"],
    cover: "jarir-06-bpmn",
    media: [
      jarirPage("01", "requirements"),
      jarirPage("02", "problem-solution"),
      jarirPage("03", "usecase-intro"),
      jarirPage("04", "usecase"),
      jarirPage("05", "class"),
      jarirPage("06", "bpmn"),
      jarirPage("07", "database"),
      jarirPage("08", "employee-ui"),
    ],
  },
  sanadak: {
    tools: ["PMI", "WBS"],
    metrics: ["32", "500,000", "8", "10"],
    hue: TEAL,
    colors: ["#24436B", "#8EC5E8"],
    cover: sanadakCover.ready ? "sanadak" : null,
    url: "https://sanadak.raghdalmrshdi.com",
    media: [sanadakCover],
  },
};

export const WORKS: Work[] = PROJECTS.map((p) => {
  const meta = META[p.id];
  if (!meta) throw new Error(`Missing META for project "${p.id}" in src/data/projects.ts`);
  return { ...p, ...meta };
});

export const workById = (id: string) => WORKS.find((w) => w.id === id);

/** URL of a work image (WebP copy at 960 or 1920 wide, or the original when there's no WebP yet). */
export const mediaSrc = (m: Pick<Media, "file" | "ext" | "webp">, size: 960 | 1920) =>
  m.webp === false ? `/work/${m.file}.${m.ext}` : `/work/webp/${m.file}-${size}.webp`;

/** The card image for a work: its cover file among its media (or a generic entry for the file). */
export const coverMedia = (w: Work): Media | null =>
  w.cover ? (w.media.find((m) => m.file === w.cover) ?? { file: w.cover, ext: "png", w: 1440, h: 900, ready: true }) : null;
