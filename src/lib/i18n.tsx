// Language: Arabic (RTL, default) or English (LTR). Every visible text is in src/i18n/ar.ts and en.ts;
// `s` is the dictionary for the current language. `t` reads the bilingual values that come from the agent's
// knowledge (project names, PROFILE…).

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Bi, Lang } from "../agent/knowledge";
import { ar, type Dict } from "../i18n/ar";
import { en } from "../i18n/en";
import { writeStore } from "./storage";

export const DICTS: Record<Lang, Dict> = { ar, en };

interface LangCtx {
  lang: Lang;
  dir: "rtl" | "ltr";
  s: Dict;
  t: (b: Bi) => string;
  toggleLang: () => void;
}

const Ctx = createContext<LangCtx | null>(null);

const initial = (): Lang => (document.documentElement.lang === "en" ? "en" : "ar");

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initial);

  useEffect(() => {
    const d = document.documentElement;
    d.lang = lang;
    d.dir = lang === "ar" ? "rtl" : "ltr";
    writeStore("local", "lang", lang);
  }, [lang]);

  const toggleLang = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const value = useMemo<LangCtx>(
    () => ({ lang, dir: lang === "ar" ? "rtl" : "ltr", s: DICTS[lang], t: (b) => b[lang], toggleLang }),
    [lang, toggleLang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang must be used inside <LangProvider>");
  return c;
}

/** Western digits with locale grouping, e.g. 411,730. */
export const fmt = (n: number, decimals = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Renders a string where **…** marks the highlighted (gold) part. */
export function Marked({ text, as: Tag = "em" }: { text: string; as?: "em" | "strong" }) {
  return (
    <>
      {text.split("**").map((part, i) => (i % 2 ? <Tag key={i}>{part}</Tag> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}
