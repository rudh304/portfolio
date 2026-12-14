import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { heroShellHtml } from "./src/lib/heroShell";

/** Injects the static opening (generated from src/data) so it paints before the JS bundle loads. */
const heroShell = (): Plugin => ({
  name: "hero-shell",
  transformIndexHtml: (html) => html.replace("<!--hero-shell-->", heroShellHtml()),
});

export default defineConfig({
  plugins: [heroShell(), react(), tailwindcss()],
});
