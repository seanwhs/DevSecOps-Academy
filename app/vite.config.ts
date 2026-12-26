import { defineConfig } from "vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// The sandbox builds into the portal's public folder with a RELATIVE base —
// required for GitHub Pages sub-path deployment (audit gate A-04).
export default defineConfig({
  root: path.resolve(here, "src/web"),
  base: "./",
  build: {
    outDir: path.resolve(here, "../website/public/app"),
    emptyOutDir: true,
    target: "es2022",
  },
});
