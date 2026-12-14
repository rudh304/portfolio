import { StrictMode, startTransition } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted fonts (no requests to Google). Alexandria (variable, 300–900) for all text,
// IBM Plex Mono only for the small code labels.
import "@fontsource-variable/alexandria/wght.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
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
