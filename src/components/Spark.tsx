// Sana's living icon: a four-pointed spark, teal with a gold heart. The flash is Sana's alone on this site.
//   calm      → a slow pulse every 3 s
//   thinking  → a quick broken flicker (the 300–600 ms before an answer)
//   answering → one bright flash; the answer's box gets a sweep of light (.flash in index.css)
// With reduced motion the spark stays still and there is no sweep (global rule in index.css).

export type SparkState = "calm" | "thinking" | "answering";

export function Spark({ state = "calm", size = 16 }: { state?: SparkState; size?: number }) {
  return (
    <svg className={`spark ${state}`} viewBox="-12 -12 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M0-11.5C.9-3.6 3.6-.9 11.5 0 3.6.9.9 3.6 0 11.5-.9 3.6-3.6.9-11.5 0-3.6-.9-.9-3.6 0-11.5Z" fill="var(--teal)" />
      <circle r="2.4" fill="var(--gold)" />
    </svg>
  );
}
