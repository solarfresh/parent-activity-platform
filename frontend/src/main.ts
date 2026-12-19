import { VueQueryPlugin } from "@tanstack/vue-query";
import { createPinia } from "pinia";
import { createApp } from "vue";

import { createAppQueryClient } from "@/api/queries";

import App from "./App.vue";
import { createAppRouter } from "./router";
import "./styles/tokens.css";
import "./style.css";

// Server-state cache (T09/T03): fresh for 5 minutes so
// returning to the map/picker shows cached lists without
// refetching; retry off so failures surface immediately, and
// coded failures push a toast (see createAppQueryClient).
const pinia = createPinia();

createApp(App)
  .use(pinia)
  .use(VueQueryPlugin, { queryClient: createAppQueryClient(pinia) })
  .use(createAppRouter())
  .mount("#app");
