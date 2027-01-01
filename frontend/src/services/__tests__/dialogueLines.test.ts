import { beforeEach, describe, expect, it } from "vitest";

import type { CatalogEntry } from "@/state/catalog";
import { setCatalogEntries } from "@/state/catalog";
import { singleAudio, singleAudioCarried } from "@/services/catalogMedia";
import { dialogueLine } from "@/services/dialogueLines";

/**
 * Dialogue line resolution (US-112 T01): a line is read from
 * its own catalog item — speaker and text from data.dialogue,
 * the recording from the item's fixed-name "audio" media,
 * resolved through catalogMedia's singleAudio pair, the audio
 * counterpart of singlePicture. Malformed items throw naming
 * the item and the field; an item whose recording has not
 * landed yet resolves with a null audioUrl.
 *
 * Fixtures are inline (like zhuyinData's): the seed-catalog
 * loader currently stops at the seek reader's stale fields,
 * which US-112 T03 removes; the cup lines below mirror the
 * real seed's values.
 */
function entry(
  key: string,
  kind: string,
  data: Record<string, unknown>,
  media: CatalogEntry["media"] = {},
): CatalogEntry {
  return { id: `id-${key}`, key, kind, name: key, media, data };
}

const CUP_REACTION = entry(
  "dialogue-mimi-seek-cup-reaction",
  "dialogue",
  {
    dialogue: {
      speaker: "character-mimi",
      text: "哇！杯子！這是我最喜歡的杯子！",
    },
  },
  {
    audio: {
      url: "media/dialogue-mimi-seek-cup-reaction/audio.mp3",
      label: "哇！杯子！這是我最喜歡的杯子！",
    },
  },
);

describe("dialogueLine", () => {
  beforeEach(() => {
    setCatalogEntries([
      CUP_REACTION,
      entry("dialogue-no-audio", "dialogue", {
        dialogue: { speaker: "character-mimi", text: "還沒有錄音的一句。" },
      }),
      entry("prop-zhuyin-card-cup", "prop", { anchorWord: "杯子" }),
      entry("dialogue-no-data", "dialogue", {}),
      entry("dialogue-empty-text", "dialogue", {
        dialogue: { speaker: "character-mimi", text: "" },
      }),
    ]);
  });

  it("resolves speaker, text and recording from the item", () => {
    const line = dialogueLine("dialogue-mimi-seek-cup-reaction");
    expect(line.speakerKey).toBe("character-mimi");
    expect(line.text).toBe("哇！杯子！這是我最喜歡的杯子！");
    expect(line.audioUrl).toBe(
      "/media/dialogue-mimi-seek-cup-reaction/audio.mp3",
    );
  });

  it("resolves with a null audioUrl while the recording has not landed", () => {
    const line = dialogueLine("dialogue-no-audio");
    expect(line.speakerKey).toBe("character-mimi");
    expect(line.text).toBe("還沒有錄音的一句。");
    expect(line.audioUrl).toBeNull();
  });

  it("throws for an unknown key", () => {
    expect(() => dialogueLine("dialogue-nope")).toThrow(
      'unknown catalog key "dialogue-nope"',
    );
  });

  it("throws naming the item when the key is not a dialogue item", () => {
    expect(() => dialogueLine("prop-zhuyin-card-cup")).toThrow(
      'dialogue line on catalog item "prop-zhuyin-card-cup": kind is "prop", not "dialogue"',
    );
  });

  it("throws naming the field when data.dialogue is missing", () => {
    expect(() => dialogueLine("dialogue-no-data")).toThrow(
      'dialogue line on catalog item "dialogue-no-data": field "dialogue" is not an object',
    );
  });

  it("throws naming the field when the text is empty", () => {
    expect(() => dialogueLine("dialogue-empty-text")).toThrow(
      'dialogue line on catalog item "dialogue-empty-text": field "dialogue.text" is not a non-empty string',
    );
  });
});

describe("catalogMedia singleAudio pair", () => {
  beforeEach(() => {
    setCatalogEntries([CUP_REACTION, entry("dialogue-no-audio", "dialogue", {
      dialogue: { speaker: "character-mimi", text: "還沒有錄音的一句。" },
    })]);
  });

  it("resolves the fixed-name audio media of an item", () => {
    expect(singleAudioCarried("dialogue-mimi-seek-cup-reaction")).toBe(true);
    expect(singleAudio("dialogue-mimi-seek-cup-reaction")).toBe(
      "/media/dialogue-mimi-seek-cup-reaction/audio.mp3",
    );
  });

  it("reports an item without the recording as not carried, and throws on resolve", () => {
    expect(singleAudioCarried("dialogue-no-audio")).toBe(false);
    expect(() => singleAudio("dialogue-no-audio")).toThrow(
      'catalog item "dialogue-no-audio" has no media "audio"',
    );
  });
});
