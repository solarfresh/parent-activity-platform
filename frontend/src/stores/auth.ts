import { defineStore } from "pinia";

import { fetchMe, logout as logoutApi, type AuthUser } from "@/api/authApi";

/** Login state (US-056 T01): loaded from /me on startup; a 401
 *  means not logged in, other failures keep the unknown state and
 *  surface as errors instead of pretending logged out. */

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null as AuthUser | null,
    loaded: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async loadMe() {
      this.user = await fetchMe();
      this.loaded = true;
    },
    async logout() {
      await logoutApi();
      this.user = null;
      this.loaded = true;
    },
  },
});
