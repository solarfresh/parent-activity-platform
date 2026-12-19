import {
  createRouter,
  createWebHistory,
  type Router,
  type RouterHistory,
} from "vue-router";

import EpisodePickerPage from "@/pages/EpisodePickerPage.vue";
import EpisodePlayerPage from "@/pages/EpisodePlayerPage.vue";
import TownMapPage from "@/pages/TownMapPage.vue";

/**
 * App routes (T07, approach A): the router owns which screen is
 * showing — town map, episode picker for a place, player for an
 * episode — replacing the hand-written screen state machine.
 * Playback state stays inside the player component, never in the
 * URL: a refresh during playback reloads the episode from the
 * start, and a shared link carries no private flow state.
 * Unknown paths land back on the map instead of a blank page.
 */
export function createAppRouter(
  history: RouterHistory = createWebHistory(),
): Router {
  return createRouter({
    history,
    routes: [
      { path: "/", name: "map", component: TownMapPage },
      {
        path: "/locations/:id",
        name: "picker",
        component: EpisodePickerPage,
        props: true,
      },
      {
        path: "/episodes/:id",
        name: "player",
        component: EpisodePlayerPage,
        props: true,
      },
      { path: "/:pathMatch(.*)*", redirect: "/" },
    ],
  });
}

