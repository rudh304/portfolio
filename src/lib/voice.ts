// Voice for Sana, only where the browser offers it. Listening uses the browser's speech recognition (Chrome sends
// the audio to its own service, hence the one-time privacy line in the panel); reading aloud uses speechSynthesis
// with a voice in the answer's language, and the button hides when there is none.

import { useEffect, useState } from "react";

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

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

/** A voice for the language, or null. */
export function voiceFor(lang: "ar" | "en"): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  return s.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null;
}

/** Re-renders when the browser's voices arrive (they load late in Chrome). */
export function useVoices() {
  const [, setN] = useState(0);
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const on = () => setN((n) => n + 1);
    s.addEventListener("voiceschanged", on);
    return () => s.removeEventListener("voiceschanged", on);
  }, []);
}

export function speak(text: string, lang: "ar" | "en", onEnd: () => void): boolean {
  const s = synth(), v = voiceFor(lang);
  if (!s || !v) return false;
  s.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/https?:\/\/\S+/g, ""));
  u.voice = v;
  u.lang = v.lang;
  u.onend = onEnd;
  u.onerror = onEnd;
  s.speak(u);
  return true;
}

export const stopSpeaking = () => synth()?.cancel();
