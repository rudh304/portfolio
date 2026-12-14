// Who Raghd is. Core facts come from src/agent/knowledge.ts so the agent and the page never disagree.

import { CONTACT, CV_HREF, PROFILE, PROJECTS, SECTIONS, type Bi } from "../agent/knowledge";

export { CONTACT, CV_HREF, PROFILE, SECTIONS };

export const LINKS = {
  email: `mailto:${CONTACT.email}`,
  linkedin: CONTACT.linkedin,
  x: "https://x.com/rudhalmrshdi",
};

/** The part of PROFILE.tagline shown in gold (with a drawn underline) in the hero. Must appear in the tagline exactly. */
export const TAGLINE_HIGHLIGHT: Bi = { ar: "أكونها", en: "I am it" };

/** Hero counters. Only real numbers. */
export const INTRO_STATS: { value: number; decimals?: number; label: Bi }[] = [
  { value: 850, label: { ar: "نموذج ذكاء اصطناعي حللته", en: "AI models analyzed" } },
  { value: 3.82, decimals: 2, label: { ar: "المعدل من 4", en: "GPA out of 4" } },
  { value: PROJECTS.length, label: { ar: "أعمال", en: "works" } },
  { value: 3, label: { ar: "منصات منشورة", en: "live platforms" } },
];
