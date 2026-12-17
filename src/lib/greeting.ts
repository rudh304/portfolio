// The intro's greeting (src/components/Intro.tsx), by the visitor's own clock when the page runs: morning from 04:00
// to 11:59, evening the rest of the day and night.

export type DayPart = "morning" | "evening";

export const dayPart = (hour: number): DayPart => (hour >= 4 && hour < 12 ? "morning" : "evening");
