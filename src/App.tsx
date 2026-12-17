import { useEffect } from "react";
import { BottomNav } from "./components/BottomNav";
import { BriefDialog } from "./components/BriefDialog";
import { CaseStudyDialog } from "./components/CaseStudy";
import { Contact, Footer } from "./components/Contact";
import { Credentials } from "./components/Credentials";
import { Hero } from "./components/Hero";
import { Intro } from "./components/Intro";
import { ParticleField } from "./components/ParticleField";
import { RoseIndex } from "./components/RoseIndex";
import { SanaChat } from "./components/SanaChat";
import { SanaSpark } from "./components/SanaSpark";
import { SanaTask } from "./components/SanaTask";
import { SanaTour } from "./components/SanaTour";
import { DataSection, GoldenPoints } from "./components/Story";
import { TopBar } from "./components/TopBar";
import { SkillsOrbit } from "./components/SkillsOrbit";
import { WorkList } from "./components/WorkList";
import { WorkModal } from "./components/WorkModal";
import { useSanaBeat } from "./lib/flash";
import { useLang } from "./lib/i18n";
import { PageProvider } from "./lib/page";
import { useSceneObserver } from "./lib/scene";
import { trackVisit } from "./lib/visitor";

export default function App() {
  const { s } = useLang();
  useSceneObserver();
  useSanaBeat();
  useEffect(() => trackVisit(), []);

  return (
    <PageProvider>
      <a href="#main" className="skip-link">
        {s.nav.skipToContent}
      </a>
      <ParticleField />
      <RoseIndex />
      <TopBar />
      <BottomNav />
      <main id="main">
        <Hero />
        <GoldenPoints />
        <DataSection />
        <WorkList />
        <SkillsOrbit />
        <Credentials />
        <Contact />
      </main>
      <Footer />
      <WorkModal />
      <CaseStudyDialog />
      <BriefDialog />
      <SanaChat />
      <SanaSpark />
      <SanaTour />
      <SanaTask />
      <Intro />
    </PageProvider>
  );
}
