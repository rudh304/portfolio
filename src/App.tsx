import { About } from "./components/About";
import { Certificates } from "./components/Certificates";
import { Contact } from "./components/Contact";
import { Icon } from "./components/icons/Icon";
import { Intro } from "./components/Intro";
import { Outliers } from "./components/Outliers";
import { SkillsTable } from "./components/SkillsTable";
import { Viewer } from "./components/Viewer";
import { WorkDataset } from "./components/WorkDataset";
import { UI } from "./data/ui";
import { useLang } from "./lib/i18n";
import { PageProvider } from "./lib/page";
import { useTheme } from "./lib/theme";

export default function App() {
  const { t, toggleLang } = useLang();
  const { theme, toggleTheme } = useTheme();

  return (
    <PageProvider>
      <a href="#main" className="sr-only z-50 rounded-md bg-gold px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t(UI.skipToContent)}
      </a>

      {/* Temporary controls: the query bar replaces this in phase 3. */}
      <div className="fixed end-3 top-3 z-30 flex gap-2">
        <button
          onClick={toggleTheme}
          className="rounded-md border border-line bg-surface/90 p-2 backdrop-blur"
          aria-label={t(theme === "dark" ? UI.themeToLight : UI.themeToDark)}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} />
        </button>
        <button onClick={toggleLang} className="mono rounded-md border border-line bg-surface/90 px-3 py-1.5 text-sm backdrop-blur" aria-label={t(UI.langSwitchLabel)}>
          {t(UI.langSwitch)}
        </button>
      </div>

      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Intro />
        <main id="main">
          <About />
          <WorkDataset />
          <SkillsTable />
          <Outliers />
          <Certificates />
          <Contact />
        </main>
      </div>

      <Viewer />
    </PageProvider>
  );
}
