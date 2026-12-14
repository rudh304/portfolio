// Runs Sana's page actions (filter, open, scroll, download) and names them, for both the hero box and the
// Ctrl/⌘ K bar.

import { useCallback } from "react";
import { SECTIONS, type Action } from "../agent/knowledge";
import { CV_HREF } from "../data/profile";
import { useLang } from "./i18n";
import { filterLabel, usePage } from "./page";

export function download(href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = "";
  a.click();
}

export function useAgentActions() {
  const { s, lang } = useLang();
  const { setFilter, openWork, scrollTo } = usePage();

  const run = useCallback(
    (a: Action) => {
      if (a.type === "filter") {
        setFilter(a.value);
        scrollTo("work");
      } else if (a.type === "open") openWork(a.projectId);
      else if (a.type === "scroll") scrollTo(a.target);
      else download(a.href ?? CV_HREF);
    },
    [setFilter, openWork, scrollTo],
  );

  const label = useCallback(
    (a: Action): string => {
      if (a.type === "filter") return `${s.query.actionFilter}: ${filterLabel(a.value, s.data.fields, lang)}`;
      if (a.type === "open") return `${s.query.actionOpen}: ${s.works[a.projectId as keyof typeof s.works]?.title ?? a.projectId}`;
      if (a.type === "scroll") {
        if (a.target === "hero") return `${s.query.actionScroll}: ${s.nav.home}`;
        const sec = SECTIONS.find((x) => x.id === a.target);
        return `${s.query.actionScroll}: ${sec ? sec.name[lang] : a.target}`;
      }
      return s.query.actionDownload;
    },
    [s, lang],
  );

  return { run, label };
}
