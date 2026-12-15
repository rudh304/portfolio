// The only place the app touches Web Storage. Every call is wrapped: in private windows, with blocked site data,
// or in sandboxed previews, even reading `window.sessionStorage` can throw — the page then just doesn't remember.

type Area = "session" | "local";

const area = (a: Area): Storage => (a === "session" ? window.sessionStorage : window.localStorage);

export function readStore(a: Area, key: string): string | null {
  try {
    return area(a).getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(a: Area, key: string, value: string): void {
  try {
    area(a).setItem(key, value);
  } catch {
    /* storage unavailable: keep going in memory */
  }
}
