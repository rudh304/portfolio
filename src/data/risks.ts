// Rasin risk register (NCA template). Likelihood × impact, before and after treatment.

import type { Bi } from "../agent/knowledge";

export interface Risk {
  id: string;
  name: Bi;
  before: [likelihood: number, impact: number];
  after: [likelihood: number, impact: number];
  treatment: Bi;
}

const REDUCE: Bi = { ar: "تقليل", en: "Reduce" };
const TRANSFER: Bi = { ar: "نقل", en: "Transfer" };

export const RISKS: Risk[] = [
  { id: "R-01", name: { ar: "الوصول غير المصرح به (غياب IAM)", en: "Unauthorized access (no IAM)" }, before: [4, 5], after: [2, 4], treatment: REDUCE },
  { id: "R-02", name: { ar: "اختراق أجهزة إنترنت الأشياء", en: "IoT device compromise" }, before: [3, 5], after: [2, 3], treatment: REDUCE },
  { id: "R-03", name: { ar: "الهندسة الاجتماعية والتسلل", en: "Social engineering and tailgating" }, before: [3, 4], after: [2, 3], treatment: REDUCE },
  { id: "R-04", name: { ar: "تسرب البيانات بلا تشفير", en: "Unencrypted data leakage" }, before: [4, 4], after: [2, 3], treatment: REDUCE },
  { id: "R-05", name: { ar: "فقدان الاستمرارية (حريق/سيل)", en: "Loss of continuity (fire/flood)" }, before: [2, 5], after: [1, 4], treatment: TRANSFER },
];

export type Level = "vlow" | "low" | "medium" | "high" | "critical";

// `text` is the label colour that keeps AA contrast on that level colour.
export const LEVELS: Record<Level, { name: Bi; range: string; color: string; text: string }> = {
  vlow: { name: { ar: "منخفض جدًا", en: "Very low" }, range: "1–3", color: "#2F7D5B", text: "#FFFFFF" },
  low: { name: { ar: "منخفض", en: "Low" }, range: "4–6", color: "#6E9E3E", text: "#0E1116" },
  medium: { name: { ar: "متوسط", en: "Medium" }, range: "7–10", color: "#C9A227", text: "#0E1116" },
  high: { name: { ar: "مرتفع", en: "High" }, range: "11–16", color: "#D9702B", text: "#0E1116" },
  critical: { name: { ar: "حرج", en: "Critical" }, range: "17–25", color: "#B3362B", text: "#FFFFFF" },
};

export const levelOf = (score: number): Level =>
  score <= 3 ? "vlow" : score <= 6 ? "low" : score <= 10 ? "medium" : score <= 16 ? "high" : "critical";

export const RISK_SUMMARY = { avgBefore: "14.6", avgAfter: "6.0", reduction: "59%" };
