import { Certificates } from "./components/Certificates";
import { ChartNav } from "./components/ChartNav";
import { Intro } from "./components/Intro";
import { Contact, Footer } from "./components/Contact";
import { QueryBar } from "./components/QueryBar";
import { Viewer } from "./components/Viewer";
import { WorkDataset } from "./components/WorkDataset";
import { UI } from "./data/ui";
import { useLang } from "./lib/i18n";
import { PageProvider } from "./lib/page";
import { useSceneObserver } from "./lib/scene";

export default function App() {
  const { t } = useLang();
  useSceneObserver();

  return (
    <PageProvider>
      <a href="#main" className="sr-only z-50 rounded-md bg-gold px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t(UI.skipToContent)}
      </a>

      <QueryBar />
      <ChartNav />

      <main id="main">
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <WorkDataset />
          <Certificates />
        </div>
        <Contact />
      </main>
      <Footer />

      <Viewer />
      <Intro />
    </PageProvider>
  );
}
