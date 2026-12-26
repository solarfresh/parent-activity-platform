import { fileURLToPath, URL } from "node:url";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // Docker dev override sets API_PROXY_TARGET=http://backend:8000;
    // plain local dev keeps proxying to localhost.
    proxy: {
      "/api": process.env.API_PROXY_TARGET ?? "http://localhost:8000",
      // Catalog media is served by the backend under /media (the
      // catalog API hands out those paths); without this entry the
      // dev server answers picture URLs with the SPA fallback and
      // every catalog picture silently fails to render.
      "/media": process.env.API_PROXY_TARGET ?? "http://localhost:8000",
    },
    watch: process.env.VITE_USE_POLLING ? { usePolling: true } : undefined,
  },
});
