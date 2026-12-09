import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Builds the web app into demo-app/dist, which demo-app/server.js serves.
// Paths are taken from this file's folder, so the build works from any cwd.
const here = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: here("."),
  plugins: [react()],
  build: {
    outDir: here("../dist"),
    emptyOutDir: true,
  },
});
