import { StrictMode, startTransition } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted fonts (no requests to Google): Arabic + Latin subsets, two weights each to keep the first paint light.
// Medium (500) renders with 400 and semibold (600) with the nearest heavier weight.
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/latin-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import "@fontsource/ibm-plex-sans-arabic/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "./index.css";
import App from "./App";
import { LangProvider } from "./lib/i18n";

// Rendered as a transition so the first render is time-sliced instead of one long main-thread task.
const root = createRoot(document.getElementById("root")!);
startTransition(() => {
  root.render(
    <StrictMode>
      <LangProvider>
        <App />
      </LangProvider>
    </StrictMode>,
  );
});
