import type { Bi } from "../agent/knowledge";

export interface Certificate {
  id: string;
  title: Bi;
  issuer: Bi;
  date: string;
  detail: Bi | null;
  file: string | null; // PDF in public/certificates/ (button hidden when null)
  /** Preview of the first page: base path of the WebP copies (-960.webp / -1920.webp), made with scripts/pdf-preview.mjs. */
  preview?: { src: string; w: number; h: number; alt: Bi };
}

export const CERTIFICATES: Certificate[] = [
  {
    id: "sdaia-ai",
    title: { ar: "مبادئ الذكاء الاصطناعي", en: "AI Fundamentals" },
    issuer: { ar: "سدايا", en: "SDAIA" },
    date: "09/2025",
    detail: { ar: "مبادرة مليون سعودي للذكاء الاصطناعي", en: "One Million Saudis in AI initiative" },
    file: "/certificates/sdaia-ai-fundamentals.pdf",
    preview: {
      src: "/certificates/sdaia-ai-fundamentals",
      w: 1920,
      h: 1358,
      alt: {
        ar: "شهادة اجتياز دورة مبادئ الذكاء الاصطناعي من الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا) باسم رغد ناصر شقير العتيبي، بتاريخ 25 سبتمبر 2025، ضمن مبادرة مليون سعودي للذكاء الاصطناعي.",
        en: "SDAIA Certificate of Achievement for the Fundamentals of Artificial Intelligence course, awarded to Raghad Nasser Shuqayr Alotaibi on 25 September 2025, part of the One Million Saudis in AI initiative.",
      },
    },
  },
  {
    id: "bi-workshop",
    title: { ar: "ورشة ذكاء الأعمال", en: "Business Intelligence Workshop" },
    issuer: { ar: "جامعة الطائف", en: "Taif University" },
    date: "11/2024",
    detail: null,
    file: null,
  },
  {
    id: "computer",
    title: { ar: "دورة الحاسب الآلي", en: "Computer Skills Course" },
    issuer: { ar: "الأكاديمية العالمية الدولية للتدريب", en: "Global International Academy for Training" },
    date: "2025",
    detail: { ar: "60 ساعة · 100/100", en: "60 hours · 100/100" },
    file: null,
  },
  {
    id: "english",
    title: { ar: "دورة اللغة الإنجليزية", en: "English Language Course" },
    issuer: { ar: "الأكاديمية العالمية الدولية للتدريب", en: "Global International Academy for Training" },
    date: "2025",
    detail: { ar: "60 ساعة · 100/100", en: "60 hours · 100/100" },
    file: null,
  },
  {
    id: "spe",
    title: { ar: "عضوية SPE International", en: "SPE International Membership" },
    issuer: { ar: "جمعية مهندسي البترول الدولية", en: "Society of Petroleum Engineers" },
    date: "2025",
    detail: { ar: "عضوة منذ 2025", en: "Member since 2025" },
    file: null,
  },
];
