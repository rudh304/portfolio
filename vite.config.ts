import { existsSync, readdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { heroShellHtml } from "./src/lib/heroShell";

/** Injects the static opening (generated from src/data) so it paints before the JS bundle loads. */
const heroShell = (): Plugin => ({
  name: "hero-shell",
  transformIndexHtml: (html) => html.replace("<!--hero-shell-->", heroShellHtml()),
});

/**
 * Production only: the opening is static HTML, so the app bundle isn't needed for the first paint.
 * Request it right after the first frame instead of from <head>, keeping it off the critical path.
 */
const loadAppAfterFirstPaint = (): Plugin => ({
  name: "load-app-after-first-paint",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src: string) =>
        `<script>requestAnimationFrame(function(){setTimeout(function(){var s=document.createElement("script");s.type="module";s.crossOrigin="";s.src=${JSON.stringify(src)};document.head.appendChild(s)})})</script>`,
      ),
  },
});

/** Image files present in public/work (and webp/) at build time, so optional covers show up once added. */
const workFiles = () => {
  const list = (dir: string, prefix = "") => (existsSync(dir) ? readdirSync(dir).map((f) => prefix + f) : []);
  return [...list("public/work"), ...list("public/work/webp", "webp/")];
};

export default defineConfig({
  plugins: [heroShell(), loadAppAfterFirstPaint(), react(), tailwindcss()],
  define: { __WORK_FILES__: JSON.stringify(workFiles()) },
});
