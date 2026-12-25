// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSpeech } from "@/composables/useSpeech";

/** jsdom's Audio never actually plays; a fake records the
 *  elements so tests can see whether a cut-off recording was
 *  really paused — settling its promise is not enough, the
 *  sound itself has to stop (an S1 line cut at the continue
 *  tap kept sounding inside S2, local verification 2026-12-24). */
class FakeAudio {
  static instances: FakeAudio[] = [];
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  paused = false;
  constructor(public url: string) {
    FakeAudio.instances.push(this);
  }
  play() {
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

beforeEach(() => {
  FakeAudio.instances = [];
  vi.stubGlobal("Audio", FakeAudio);
});

describe("useSpeech recordings", () => {
  it("starting a new line pauses the recording it cuts off", async () => {
    const speech = useSpeech();
    const first = speech.speak({ kind: "recording", url: "a.mp3" });
    const second = speech.speak({ kind: "recording", url: "b.mp3" });
    expect(FakeAudio.instances[0].paused).toBe(true);
    await expect(first).resolves.toBe(false);
    FakeAudio.instances[1].onended?.();
    await expect(second).resolves.toBe(true);
  });

  it("cancel() pauses the sounding recording", async () => {
    const speech = useSpeech();
    const pending = speech.speak({ kind: "recording", url: "a.mp3" });
    speech.cancel();
    expect(FakeAudio.instances[0].paused).toBe(true);
    await expect(pending).resolves.toBe(false);
  });

  it("muting mid-line pauses the recording", async () => {
    const speech = useSpeech();
    const pending = speech.speak({ kind: "recording", url: "a.mp3" });
    speech.toggleMuted();
    expect(FakeAudio.instances[0].paused).toBe(true);
    await expect(pending).resolves.toBe(true);
  });
});
