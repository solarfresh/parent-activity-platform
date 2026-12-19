import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { createPinia } from "pinia";
import { createApp } from "vue";

import App from "./App.vue";
import { createAppRouter } from "./router";
import "./styles/tokens.css";
import "./style.css";

// Server-state cache (T09): fresh for 5 minutes so returning to
// the map/picker shows cached lists without refetching; retry
// off so failures surface immediately on the error screens.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
});

createApp(App)
  .use(createPinia())
  .use(VueQueryPlugin, { queryClient })
  .use(createAppRouter())
  .mount("#app");
