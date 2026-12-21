import {
  createRouter,
  createWebHistory,
  type Router,
  type RouterHistory,
} from "vue-router";

import AdminGroupsPage from "@/components/pages/AdminGroupsPage.vue";
import LandingPage from "@/components/pages/LandingPage.vue";
import LoginPage from "@/components/pages/LoginPage.vue";
import SituationPickerPage from "@/components/pages/SituationPickerPage.vue";
import SituationPlayerPage from "@/components/pages/SituationPlayerPage.vue";
import TownMapPage from "@/components/pages/TownMapPage.vue";

/**
 * App routes (T07, approach A): the router owns which screen is
 * showing — town map, situation picker for a place, player for an
 * situation — replacing the hand-written screen state machine.
 * Playback state stays inside the player component, never in the
 * URL: a refresh during playback reloads the situation from the
 * start, and a shared link carries no private flow state.
 * Unknown paths land back on the map instead of a blank page.
 */
export function createAppRouter(
  history: RouterHistory = createWebHistory(),
): Router {
  return createRouter({
    history,
    routes: [
      { path: "/", name: "landing", component: LandingPage },
      { path: "/map", name: "map", component: TownMapPage },
      { path: "/login", name: "login", component: LoginPage },
      {
        path: "/admin/groups",
        name: "admin-groups",
        component: AdminGroupsPage,
      },
      {
        path: "/locations/:id",
        name: "picker",
        component: SituationPickerPage,
        props: true,
      },
      {
        path: "/situations/:id",
        name: "player",
        component: SituationPlayerPage,
        props: true,
      },
      { path: "/:pathMatch(.*)*", redirect: "/" },
    ],
  });
}

