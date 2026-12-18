import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Regression guard for optimization T01: App must validate a
 * fetched script against the frontend picture/background
 * registries before handing it to the player. PR #61 added this
 * boundary and the F3 App rewrite (#88) silently dropped it, so
 * an invalid script threw during player mount and left a blank
 * page. The validation rules themselves are covered in
 * useScriptFlow.test.ts; this test guards the App wiring and its
 * order — validate first, only then assign the script and enter
 * playback — because that ordering is what keeps a validation
 * failure on the load-error screen (retry / back-to-map).
 */
const appSource = readFileSync(
  fileURLToPath(new URL("../App.vue", import.meta.url)),
  "utf8",
);

describe("App pre-mount script validation (T01)", () => {
  it("validates with both registries before assigning the script", () => {
    const validateAt = appSource.indexOf(
      "validateScript(loaded, propPictureIds, sceneBackgroundIds)",
    );
    const assignAt = appSource.indexOf("script.value = loaded");
    const playingAt = appSource.indexOf("scriptLoaded(nav.value)");

    expect(validateAt).toBeGreaterThan(-1);
    expect(assignAt).toBeGreaterThan(validateAt);
    expect(playingAt).toBeGreaterThan(validateAt);
  });

  it("keeps the stale-response guard ahead of validation", () => {
    const staleGuardAt = appSource.indexOf(
      "if (nav.value.loadCount !== loadCount) return;",
    );
    const validateAt = appSource.indexOf("validateScript(loaded,");

    expect(staleGuardAt).toBeGreaterThan(-1);
    expect(validateAt).toBeGreaterThan(staleGuardAt);
  });
});
