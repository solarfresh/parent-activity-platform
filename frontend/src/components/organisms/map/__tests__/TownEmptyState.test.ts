import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";

import TownEmptyState from "@/components/organisms/map/TownEmptyState.vue";

describe("town empty state", () => {
  it("renders the child text, parent copy, and retry button", async () => {
    const html = await renderToString(createSSRApp(TownEmptyState));
    expect(html).toContain("小鎮還在準備");
    expect(html).toContain("小鎮重建中，請稍後再來");
    expect(html).toContain("再試一次");
  });
});
