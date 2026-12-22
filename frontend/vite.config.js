import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const projectPath = (path) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  server: {
    proxy: { "/api": "http://127.0.0.1:8000" },
    fs: {
      allow: [
        projectPath("."),
        projectPath("../shared"),
        projectPath("../node_modules"),
      ],
      deny: [
        "**/.data/**",
        "**/.env",
        "**/.env.*",
        "**/*.{crt,pem}",
        "**/.git/**",
      ],
    },
  },
  build: { outDir: projectPath("../dist"), emptyOutDir: true },
});
