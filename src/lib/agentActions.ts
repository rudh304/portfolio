// Runs Sana's page actions (filter, open, case study, scroll, download, copy, links, tour) and names them, for the
// chat panel and the hero box.

import { useCallback } from "react";
import { SECTIONS, type Action } from "../agent/knowledge";
import { useLang } from "./i18n";
import { filterLabel, usePage } from "./page";
import { startTour } from "./sana";

export function download(href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = "";
  a.click();
}

/** Copies text; false when the browser refuses (the panel then shows the text instead). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function useAgentActions() {
  const { s, lang } = useLang();
  const { setFilter, openWork, openCase, scrollTo } = usePage();

  const run = useCallback(
    (a: Action) => {
      switch (a.type) {
        case "filter":
          setFilter(a.value);
          scrollTo("work");
          break;
        case "open":
          openWork(a.projectId);
          break;
        case "case":
          openCase(a.projectId);
          break;
        case "scroll":
          scrollTo(a.target);
          break;
        case "download":
          download(a.href);
          break;
        case "link":
          if (a.kind === "email") location.href = a.href;
          else window.open(a.href, "_blank", "noopener,noreferrer");
          break;
        case "copy":
          void copyText(a.value);
          break;
        case "tour":
          startTour();
          break;
        case "match":
          break; // the panel shows its form
      }
    },
    [setFilter, openWork, openCase, scrollTo],
  );

  const label = useCallback(
    (a: Action): string => {
      const title = (id: string) => s.works[id as keyof typeof s.works]?.title ?? id;
      switch (a.type) {
        case "filter":
          return `${s.query.actionFilter}: ${filterLabel(a.value, s.data.fields, lang)}`;
        case "open":
          return `${s.query.actionOpen}: ${title(a.projectId)}`;
        case "case":
          return `${s.sana.openCase}: ${title(a.projectId)}`;
        case "scroll": {
          if (a.target === "hero") return `${s.query.actionScroll}: ${s.nav.home}`;
          const sec = SECTIONS.find((x) => x.id === a.target);
          return `${s.query.actionScroll}: ${sec ? sec.name[lang] : a.target}`;
        }
        case "download":
          return s.query.actionDownload;
        case "copy":
          return s.sana.copyEmail;
        case "link":
          return a.kind === "email" ? s.sana.writeHer : a.kind === "linkedin" ? "LinkedIn" : "X";
        case "tour":
          return s.sana.tourBtn;
        case "match":
          return s.sana.matchBtn;
      }
    },
    [s, lang],
  );

  return { run, label };
}
