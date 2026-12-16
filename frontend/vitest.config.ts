import { fileURLToPath, URL } from "node:url";

import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// Flow-layer tests (issue #54): the script flow and the pure state
// mapping run in Node without a browser. The Vue plugin is here so
// tests can import the prop-picture registry (which maps ids to
// picture components) for load-time id validation; component
// rendering tests are a later batch.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
