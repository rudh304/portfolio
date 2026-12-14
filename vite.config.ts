import { existsSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/** Image files present in public/work (and webp/) at build time, so optional covers show up once added. */
const workFiles = () => {
  const list = (dir: string, prefix = "") => (existsSync(dir) ? readdirSync(dir).map((f) => prefix + f) : []);
  return [...list("public/work"), ...list("public/work/webp", "webp/")];
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __WORK_FILES__: JSON.stringify(workFiles()) },
});
