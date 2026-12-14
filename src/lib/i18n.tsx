import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Bi, Lang } from "../agent/knowledge";

interface LangCtx {
  lang: Lang;
  dir: "rtl" | "ltr";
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
    try {
      localStorage.setItem("lang", lang);
    } catch {
      /* storage unavailable: preference just isn't remembered */
    }
  }, [lang]);

  const toggleLang = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const value = useMemo<LangCtx>(
    () => ({ lang, dir: lang === "ar" ? "rtl" : "ltr", t: (b) => b[lang], toggleLang }),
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
