import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { defineConfig } from "vite";

const projectPath = (path) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  define: {
    "import.meta.env.HAS_LOCAL_BACKGROUND": JSON.stringify(
      existsSync(projectPath("./public/local-music/yeu-lai-tu-dau.mp3")),
    ),
  },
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
