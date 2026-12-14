import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const root = dirname(fileURLToPath(import.meta.url));

function methodologyRoute(): Plugin {
  const rewrite = (url: string | undefined) => {
    const path = url?.split("?")[0];
    if (path === "/methodology" || path === "/methodology/") return "/";
    return url;
  };
  return {
    name: "methodology-route",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = rewrite(req.url);
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = rewrite(req.url);
        next();
      });
    },
    closeBundle() {
      const html = readFileSync(resolve(root, "dist/index.html"), "utf8");
      const dir = resolve(root, "dist/methodology");
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, "index.html"), html);
    },
  };
}

export default defineConfig({
  plugins: [react(), methodologyRoute()],
  build: {
    sourcemap: false,
  },
});
