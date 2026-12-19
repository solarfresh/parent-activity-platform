import { createApp } from "vue";

import App from "./App.vue";
import { createAppRouter } from "./router";
import "./styles/tokens.css";
import "./style.css";

createApp(App).use(createAppRouter()).mount("#app");
