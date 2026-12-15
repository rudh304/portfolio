// «الشهادات والتطوع»: five cards, in this order. Texts in src/i18n (certs.items[id]).

export interface Credential {
  id: "sdaia" | "datasci" | "bi" | "spe" | "event";
  hue: string;
  file: string | null; // PDF in public/certificates/
  /** First-page preview: base path of the WebP copies (-960.webp / -1920.webp), made with scripts/pdf-preview.mjs. */
  preview?: { src: string; w: number; h: number };
}

export const CREDENTIALS: Credential[] = [
  {
    id: "sdaia",
    hue: "var(--teal)",
    file: "/certificates/sdaia-ai-fundamentals.pdf",
    preview: { src: "/certificates/sdaia-ai-fundamentals", w: 1920, h: 1358 },
  },
  {
    id: "datasci",
    hue: "var(--rose)",
    file: "/certificates/beyond-ai-intro-data-science.pdf",
    preview: { src: "/certificates/beyond-ai-intro-data-science", w: 1920, h: 1358 },
  },
  { id: "bi", hue: "var(--gold)", file: null },
  { id: "spe", hue: "var(--rose)", file: null },
  { id: "event", hue: "var(--teal)", file: null },
];
