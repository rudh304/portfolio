// The intro's greeting (src/components/Intro.tsx), by the visitor's own clock when the page runs: morning from 00:00
// to 11:59, evening from 12:00 to 23:59.

export type DayPart = "morning" | "evening";

export const dayPart = (hour: number): DayPart => (hour < 12 ? "morning" : "evening");
