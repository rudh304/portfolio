import { Certificates } from "./components/Certificates";
import { ChartNav } from "./components/ChartNav";
import { Contact } from "./components/Contact";
import { QueryBar } from "./components/QueryBar";
import { Viewer } from "./components/Viewer";
import { WorkDataset } from "./components/WorkDataset";
import { UI } from "./data/ui";
import { useLang } from "./lib/i18n";
import { PageProvider } from "./lib/page";

export default function App() {
  const { t } = useLang();

  return (
    <PageProvider>
      <a href="#main" className="sr-only z-50 rounded-md bg-gold px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t(UI.skipToContent)}
      </a>

      <QueryBar />
      <ChartNav />

      {/* The opening (#top) is static HTML in index.html, generated from src/data by src/lib/heroShell.ts. */}
      <div className="mx-auto max-w-6xl px-4 pb-16 md:px-8 xl:pb-0">
        <main id="main">
          <WorkDataset />
          <Certificates />
          <Contact />
        </main>
      </div>

      <Viewer />
    </PageProvider>
  );
}
