// Rasin risk register (NCA template): likelihood × impact, before and after treatment.
// Names, treatments and level labels are in src/i18n (heat.risks, heat.levels).

export interface Risk {
  id: "R-01" | "R-02" | "R-03" | "R-04" | "R-05";
  before: [likelihood: number, impact: number];
  after: [likelihood: number, impact: number];
}

export const RISKS: Risk[] = [
  { id: "R-01", before: [4, 5], after: [2, 4] },
  { id: "R-02", before: [3, 5], after: [2, 3] },
  { id: "R-03", before: [3, 4], after: [2, 3] },
  { id: "R-04", before: [4, 4], after: [2, 3] },
  { id: "R-05", before: [2, 5], after: [1, 4] },
];

export type Level = "vlow" | "low" | "medium" | "high" | "critical";

// `text` is the label colour that keeps AA contrast on that level colour.
export const LEVELS: Record<Level, { range: string; color: string; text: string }> = {
  vlow: { range: "1–3", color: "#2F7D5B", text: "#FFFFFF" },
  low: { range: "4–6", color: "#6E9E3E", text: "#0E1116" },
  medium: { range: "7–10", color: "#C9A227", text: "#0E1116" },
  high: { range: "11–16", color: "#D9702B", text: "#0E1116" },
  critical: { range: "17–25", color: "#B3362B", text: "#FFFFFF" },
};

export const levelOf = (score: number): Level =>
  score <= 3 ? "vlow" : score <= 6 ? "low" : score <= 10 ? "medium" : score <= 16 ? "high" : "critical";

export const RISK_SUMMARY = { avgBefore: "14.6", avgAfter: "6.0", reduction: "59%" };
