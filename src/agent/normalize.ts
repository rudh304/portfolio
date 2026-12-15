// Text normalization for Arabic (MSA + Saudi dialect) and English.

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function isArabic(text: string): boolean {
  return /[؀-ۿ]/.test(text);
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(DIACRITICS, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[^\p{L}\p{N}\s+#.]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const AR_PREFIXES = ["وال", "بال", "فال", "كال", "لل", "ال"];
const AR_SUFFIXES = ["ها", "هم", "ات", "ين", "ون", "ه", "ي"];

/** Light stemming: strips common Arabic clitics so "بالبيانات" ~ "بيانات". */
export function stem(token: string): string {
  let t = token;
  if (/[؀-ۿ]/.test(t)) {
    for (const p of AR_PREFIXES) {
      if (t.startsWith(p) && t.length - p.length >= 3) { t = t.slice(p.length); break; }
    }
    for (const s of AR_SUFFIXES) {
      if (t.endsWith(s) && t.length - s.length >= 3) { t = t.slice(0, -s.length); break; }
    }
  } else if (t.length > 4 && t.endsWith("s")) {
    t = t.slice(0, -1);
  }
  return t;
}

export function tokens(text: string): string[] {
  return normalize(text).split(" ").filter(Boolean).map(stem);
}

/**
 * True when a keyword (one or more words) appears in the question.
 * Each keyword word must match a question token exactly or as a prefix (≥3 chars).
 */
export function hasKeyword(questionNorm: string, questionTokens: string[], keyword: string): boolean {
  const k = normalize(keyword);
  if (!k) return false;
  if (k.includes(" ") || /[+#.]/.test(k)) return questionNorm.includes(k);
  const ks = stem(k);
  return questionTokens.some((t) => t === ks || (ks.length >= 3 && t.startsWith(ks)) || (t.length >= 3 && ks.startsWith(t) && ks.length - t.length <= 1));
}
