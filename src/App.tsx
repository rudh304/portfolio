import { useCallback, useEffect, useState } from "react";
import { About } from "./components/About";
import { Certificates } from "./components/Certificates";
import { ChartNav } from "./components/ChartNav";
import { Contact } from "./components/Contact";
import { InspectLayer } from "./components/InspectLayer";
import { Outliers } from "./components/Outliers";
import { QueryBar } from "./components/QueryBar";
import { SkillsTable } from "./components/SkillsTable";
import { Viewer } from "./components/Viewer";
import { VisitPanel } from "./components/VisitPanel";
import { VisitReport } from "./components/VisitReport";
import { WorkDataset } from "./components/WorkDataset";
import { UI } from "./data/ui";
import { useLang } from "./lib/i18n";
import { PageProvider } from "./lib/page";
import { useTheme } from "./lib/theme";
import { useVisitTracker } from "./lib/useVisitTracker";

/** Mounted inside PageProvider so it can see the open viewer. */
function VisitTracker() {
  useVisitTracker();
  return null;
}

export default function App() {
  const { t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const [inspect, setInspect] = useState(false);
  const toggleInspect = useCallback(() => setInspect((v) => !v), []);
  const exitInspect = useCallback(() => setInspect(false), []);

  // "I" toggles inspect mode (not while typing or while the viewer is open).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "i" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, [contenteditable]") || document.querySelector("dialog[open]")) return;
      toggleInspect();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [toggleInspect]);

  return (
    <PageProvider>
      <a href="#main" className="sr-only z-50 rounded-md bg-gold px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t(UI.skipToContent)}
      </a>

      <QueryBar inspect={inspect} toggleInspect={toggleInspect} theme={theme} toggleTheme={toggleTheme} />
      <ChartNav />

      {/* The opening (#top) is static HTML in index.html, generated from src/data by src/lib/heroShell.ts. */}
      <div className="mx-auto max-w-6xl px-4 pb-16 md:px-8 xl:pb-0">
        <main id="main">
          <About />
          <WorkDataset />
          <SkillsTable />
          <Outliers />
          <Certificates />
          <VisitReport />
          <Contact />
        </main>
      </div>

      <VisitPanel />
      <VisitTracker />
      <Viewer />
      <InspectLayer active={inspect} onExit={exitInspect} />
    </PageProvider>
  );
}
