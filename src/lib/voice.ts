// Voice for Sana's visitors, only where the browser offers it: the visitor asks by voice (speech recognition; Chrome
// sends the audio to its own service, hence the one-time privacy line), and Sana answers in writing.

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecognitionCtor = new () => Recognition;

const Ctor = (): RecognitionCtor | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const canListen = () => !!Ctor();

/** Starts listening; the text heard so far goes to onText. Returns a stop function. */
export function listen(lang: "ar" | "en", onText: (t: string) => void, onEnd: () => void): () => void {
  const R = Ctor();
  if (!R) {
    onEnd();
    return () => {};
  }
  const rec = new R();
  rec.lang = lang === "ar" ? "ar-SA" : "en-US";
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => onText(Array.from(e.results, (r) => r[0].transcript).join(""));
  rec.onend = onEnd;
  rec.onerror = onEnd;
  try {
    rec.start();
  } catch {
    onEnd();
  }
  return () => rec.stop();
}
