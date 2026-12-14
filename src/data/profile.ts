// Who Raghd is. Core facts come from src/agent/knowledge.ts so the agent and the page never disagree.

import { CONTACT, CV_HREF, PROFILE, PROJECTS, SECTIONS, type Bi } from "../agent/knowledge";

export { CONTACT, CV_HREF, PROFILE, SECTIONS };

export const LINKS = {
  email: `mailto:${CONTACT.email}`,
  linkedin: CONTACT.linkedin,
  x: "https://x.com/rudhalmrshdi",
};

export const ABOUT: Bi[] = [
  {
    ar: "أدرس نظم المعلومات الإدارية، وأجمع بين تحليل البيانات وبناء الويب: أحلل الأرقام في Power BI، ثم أبني المنصات التي تشرحها.",
    en: "I study Management Information Systems and work where data analysis meets web building: I analyze numbers in Power BI, then build the platforms that explain them.",
  },
  {
    ar: "أبدأ دائمًا بفهم المشكلة: أحلل العمليات وأجمع المتطلبات وأنمذجها، ثم أختار الأداة المناسبة.",
    en: "I always start with the problem: I analyze processes, gather and model requirements, then choose the right tool.",
  },
];

/** The part of PROFILE.tagline shown in gold in the opening. Must appear in the tagline text exactly. */
export const TAGLINE_HIGHLIGHT: Bi = { ar: "أكونها", en: "I am it" };

/** Numbers counted up in the intro. Only real numbers from the brief. */
export const INTRO_STATS: { value: number; decimals?: number; label: Bi }[] = [
  { value: 850, label: { ar: "نموذج ذكاء اصطناعي حللته", en: "AI models analyzed" } },
  { value: 3.82, decimals: 2, label: { ar: "المعدل من 4", en: "GPA out of 4" } },
  { value: PROJECTS.length, label: { ar: "أعمال موثّقة", en: "documented works" } },
  { value: 3, label: { ar: "منصات تفاعلية منشورة", en: "live interactive platforms" } },
];
