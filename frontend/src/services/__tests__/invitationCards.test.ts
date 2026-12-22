import { describe, expect, it } from "vitest";

import type { LearningSituationSummary } from "@/interfaces/map";
import { createInvitationSession } from "@/services/invitationCards";

/** Deterministic random source so composition rules are testable. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

let counter = 0;
function situation(
  learningGoal: string,
  senderId: string | null,
): LearningSituationSummary {
  counter += 1;
  return {
    id: `situation-${counter}`,
    name: `情境${counter}`,
    learningGoal,
    title: `情境${counter}`,
    status: "published",
    locationId: "school",
    revision: 1,
    formatVersion: "1",
    senderId,
    representativePropId: senderId ? `prop-${counter}` : null,
    invitationText: senderId ? "來找我玩，好嗎？" : "",
  };
}

function ids(cards: { situation: LearningSituationSummary }[]): string[] {
  return cards.map((card) => card.situation.id);
}

describe("invitationCards", () => {
  it("draws three batches of three without repeats, varied goals and senders", () => {
    const situations = Array.from({ length: 12 }, (_, i) =>
      situation(`goal-${i % 4}`, `sender-${i}`),
    );
    const session = createInvitationSession(situations, seededRandom(7));
    const seen = new Set<string>();
    for (let batch = 0; batch < 3; batch += 1) {
      const cards = session.currentBatch;
      expect(cards).toHaveLength(3);
      expect(new Set(cards.map((c) => c.situation.learningGoal)).size).toBe(3);
      expect(new Set(cards.map((c) => c.senderId)).size).toBe(3);
      for (const id of ids(cards)) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
      if (batch < 2) {
        expect(session.canSwap).toBe(true);
        session.swapBatch();
      }
    }
    expect(session.batchNumber).toBe(3);
    expect(session.canSwap).toBe(false);
    expect(session.mustUseBoard).toBe(true);
    // Swapping past the third batch changes nothing.
    const before = ids(session.currentBatch);
    expect(ids(session.swapBatch())).toEqual(before);
  });

  it("degrades to same goal with different senders for the first four episodes", () => {
    const situations = Array.from({ length: 4 }, (_, i) =>
      situation("認識注音", `sender-${i}`),
    );
    const session = createInvitationSession(situations, seededRandom(3));
    expect(session.currentBatch).toHaveLength(3);
    expect(new Set(session.currentBatch.map((c) => c.senderId)).size).toBe(3);
    session.swapBatch();
    // Second batch only has the remaining new card, no repeats.
    expect(session.currentBatch).toHaveLength(1);
    expect(session.canSwap).toBe(false);
    expect(session.mustUseBoard).toBe(true);
  });

  it("keeps situations without a complete card out of the pool", () => {
    const situations = [
      situation("認識注音", "sender-1"),
      situation("認識注音", null),
      { ...situation("認識注音", "sender-2"), invitationText: "" },
    ];
    const session = createInvitationSession(situations, seededRandom(1));
    expect(session.currentBatch).toHaveLength(1);
    expect(session.currentBatch[0].senderId).toBe("sender-1");
  });

  it("refills the played slot and keeps unchosen cards", () => {
    const situations = Array.from({ length: 6 }, (_, i) =>
      situation(`goal-${i}`, `sender-${i}`),
    );
    const session = createInvitationSession(situations, seededRandom(5));
    const before = session.currentBatch;
    session.acceptCard(before[0].situation.id);
    const after = session.refillAfterPlay();
    expect(after).toHaveLength(3);
    expect(ids(after)).toContain(before[1].situation.id);
    expect(ids(after)).toContain(before[2].situation.id);
    expect(ids(after)).not.toContain(before[0].situation.id);
  });

  it("reports exhausted after every card is played", () => {
    const situations = Array.from({ length: 2 }, (_, i) =>
      situation("認識注音", `sender-${i}`),
    );
    const session = createInvitationSession(situations, seededRandom(2));
    for (const card of session.currentBatch) {
      session.acceptCard(card.situation.id);
    }
    session.refillAfterPlay();
    expect(session.currentBatch).toHaveLength(0);
    expect(session.exhausted).toBe(true);
  });

  it("guides to the board when the pool is empty", () => {
    const session = createInvitationSession(
      [situation("認識注音", null)],
      seededRandom(1),
    );
    expect(session.currentBatch).toHaveLength(0);
    expect(session.canSwap).toBe(false);
    expect(session.mustUseBoard).toBe(true);
  });
});
