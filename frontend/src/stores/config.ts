import { defineStore } from "pinia";

import { fetchRuntimeConfig, type RuntimeConfig } from "@/api/configApi";

/** Runtime config (issue #189 T02): loaded once by App.vue at
 *  startup, before any page renders. A failed load keeps the
 *  unloaded state and surfaces as an error: config failing means
 *  the backend is unreachable, and the materials come from the
 *  same backend, so the app shows its startup error instead of
 *  pretending to work. */

export const useConfigStore = defineStore("config", {
  state: () => ({
    config: null as RuntimeConfig | null,
    loaded: false,
  }),
  actions: {
    async load() {
      this.config = await fetchRuntimeConfig();
      this.loaded = true;
    },
  },
});
