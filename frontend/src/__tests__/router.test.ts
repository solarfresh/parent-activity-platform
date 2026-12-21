import { describe, expect, it } from "vitest";

import { createMemoryHistory } from "vue-router";

import { createAppRouter } from "@/router";

const router = createAppRouter(createMemoryHistory());

// Route table (T07): map, picker, and player are routes;
// playback state stays in the player component, not the URL.
describe("app routes (T07)", () => {
  it("opens on the landing, map stays public", () => {
    expect(router.resolve("/").name).toBe("landing");
    expect(router.resolve("/map").name).toBe("map");
  });

  it("picker route carries the location id", () => {
    const route = router.resolve("/locations/abc-123");
    expect(route.name).toBe("picker");
    expect(route.params.id).toBe("abc-123");
  });

  it("player route carries the situation id", () => {
    const route = router.resolve("/situations/def-456");
    expect(route.name).toBe("player");
    expect(route.params.id).toBe("def-456");
  });

  it("login route is reachable", () => {
    expect(router.resolve("/login").name).toBe("login");
  });

  it("unknown paths redirect to the landing", async () => {
    await router.push("/no-such-screen");
    expect(router.currentRoute.value.path).toBe("/");
  });
});
