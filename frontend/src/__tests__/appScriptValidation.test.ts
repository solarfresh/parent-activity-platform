import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Regression guard for optimization T01: The script query must validate a
 * fetched script against the known picture/background lists
 * (component registries plus, since US-079, the catalog data)
 * before handing it to the player. PR #61 added this
 * boundary and the F3 App rewrite (#88) silently dropped it, so
 * an invalid script threw during player mount and left a blank
 * page. The validation rules themselves are covered in
 * useScriptFlow.test.ts; this test guards the player-page wiring and its
 * order — validate first, only then assign the script and enter
 * playback — because that ordering is what keeps a validation
 * failure on the load-error screen (retry / back-to-map).
 */
const appSource = readFileSync(
  fileURLToPath(new URL("../api/queries.ts", import.meta.url)),
  "utf8",
);

describe("Player page pre-mount script validation (T01)", () => {
  it("validates with both registries inside the script queryFn", () => {
    const fetchAt = appSource.indexOf("getSituationScript(situationId.value)");
    const validateAt = appSource.indexOf("validateScript(");
    const picturesAt = appSource.indexOf("...propPictureIds");
    const layeredAt = appSource.indexOf("...catalogPictureKeys()");
    expect(picturesAt).toBeGreaterThan(validateAt);
    expect(layeredAt).toBeGreaterThan(validateAt);
    const returnAt = appSource.indexOf("return loaded;");
    expect(fetchAt).toBeGreaterThan(-1);
    expect(validateAt).toBeGreaterThan(fetchAt);
    expect(returnAt).toBeGreaterThan(validateAt);
  });
});
