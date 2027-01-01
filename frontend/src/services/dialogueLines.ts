import type { DialogueLine } from "@/interfaces/dialogue";
import { singleAudio, singleAudioCarried } from "@/services/catalogMedia";
import { catalogEntryOf } from "@/state/catalog";

/**
 * Dialogue line resolution (US-112 T01): the one entry every
 * segment reads reusable lines through. A line lives on its
 * own catalog item (kind "dialogue") as data.dialogue —
 * speaker and text — with its recording on the same item
 * under the fixed media name "audio", resolved through
 * catalogMedia like every catalog media reference. Nothing
 * here reads media labels: the text is data.dialogue.text.
 *
 * Malformed items throw naming the item and the field — no
 * silent substitute line. An item that carries no recording
 * yet is not malformed: audioUrl comes back null and the
 * caller decides what that means for its segment.
 */
export function dialogueLine(key: string): DialogueLine {
  const entry = catalogEntryOf(key);
  if (entry.kind !== "dialogue") {
    fail(key, `kind is "${entry.kind}", not "dialogue"`);
  }
  const raw = entry.data.dialogue;
  if (!isRecord(raw)) {
    fail(key, 'field "dialogue" is not an object');
  }
  const dialogue = raw as Record<string, unknown>;
  return {
    speakerKey: readString(dialogue, key, "speaker"),
    text: readString(dialogue, key, "text"),
    audioUrl: singleAudioCarried(key) ? singleAudio(key) : null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(key: string, detail: string): never {
  throw new Error(`dialogue line on catalog item "${key}": ${detail}`);
}

function readString(
  record: Record<string, unknown>,
  key: string,
  field: string,
): string {
  const value = record[field];
  if (typeof value !== "string" || !value) {
    fail(key, `field "dialogue.${field}" is not a non-empty string`);
  }
  return value as string;
}
