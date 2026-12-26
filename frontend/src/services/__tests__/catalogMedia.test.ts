import { describe, expect, it } from "vitest";

import {
  backgroundIds,
  characterIds,
  zhuyinCardIds,
} from "@/__tests__/seedCatalog";
import type { SceneLayer } from "@/interfaces/flow";
import {
  carriedPictureUrl,
  layerPictureRef,
  recordingUrl,
  singlePicture,
  singlePictureById,
  singlePictureCarried,
} from "@/services/catalogMedia";

describe("catalogMedia recording resolution (US-098)", () => {
  it("resolves a line recording on its speaker's catalog item", () => {
    const url = recordingUrl(
      characterIds.rabbit,
      "buzto-courtyard-swap-card",
    );
    expect(url).toContain("buzto-courtyard-swap-card");
    expect(url).toContain(".mp3");
  });

  it("throws naming the item and key for a recording the catalog does not carry", () => {
    expect(() =>
      recordingUrl(characterIds.cat, "no-such-recording"),
    ).toThrow(
      'catalog item "character-mimi" has no media "no-such-recording"',
    );
  });

  it("throws for a speaker id the catalog does not know", () => {
    expect(() => recordingUrl("no-such-id", "any-key")).toThrow(
      'unknown catalog id "no-such-id"',
    );
  });
});

describe("catalogMedia picture resolution", () => {
  it("a character layer resolves to its pose picture", () => {
    const layer: SceneLayer = {
      kind: "character",
      id: characterIds.cat,
      pose: "hold-box",
      x: 0,
      y: 0,
      height: 50,
    };
    expect(layerPictureRef(layer)).toEqual({
      key: "character-mimi",
      name: "hold-box",
    });
  });

  it("a picture layer resolves to the item's single image", () => {
    const layer: SceneLayer = {
      kind: "picture",
      id: zhuyinCardIds.cup,
      x: 0,
      y: 0,
      height: 50,
    };
    expect(layerPictureRef(layer)).toEqual({
      key: "prop-zhuyin-card-cup",
      name: "image",
    });
  });

  it("a background named by id resolves to its image and label", () => {
    const picture = singlePictureById(backgroundIds.courtyardTree);
    expect(picture.src).toContain("image");
    expect(typeof picture.label).toBe("string");
  });

  it("a keyed single picture carries source and label together", () => {
    const picture = singlePicture("prop-zhuyin-card-cup");
    expect(picture.src).toContain("image");
    expect(picture.label.length).toBeGreaterThan(0);
  });
});

describe("catalogMedia carried-picture checks", () => {
  it("a carried ref resolves, a missing one returns null", () => {
    expect(
      carriedPictureUrl({ key: "character-mimi", name: "wave" }),
    ).toContain("wave");
    expect(
      carriedPictureUrl({ key: "character-mimi", name: "no-such-pose" }),
    ).toBeNull();
  });

  it("singlePictureCarried reports the item's image picture", () => {
    expect(singlePictureCarried("prop-zhuyin-card-cup")).toBe(true);
    expect(singlePictureCarried("character-mimi")).toBe(false);
  });
});
