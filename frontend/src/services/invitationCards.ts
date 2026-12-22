import type { LearningSituationSummary } from "@/interfaces/map";

/**
 * Invitation-card drawing for one visit to a place (US-066).
 *
 * Rules from the tracker: a batch is three cards with different
 * learning goals and different senders, three batches never
 * repeat a card, and after the third batch the child is guided
 * to the notice board instead of swapping again (D03, D04).
 * When goals run short the draw degrades in order: same goal
 * with different senders, then any sender, then fewer cards.
 * Playing a card keeps the unchosen ones and refills the played
 * slot from cards not seen yet this visit (D06). A session is
 * one visit; nothing is stored between visits (D08), and the
 * draw is neutral: it never reads private family records.
 *
 * Situations without a complete card (sender, representative
 * prop, invitation sentence) stay out of the pool: the card
 * face and the spoken invitation cannot be presented without
 * them. They join once US-076 backfills and requires the fields.
 */

export interface InvitationCard {
  situation: LearningSituationSummary;
  senderId: string;
  representativePropId: string;
  invitationText: string;
}

const BATCH_SIZE = 3;
const MAX_BATCHES = 3;

function toCard(situation: LearningSituationSummary): InvitationCard | null {
  if (!situation.senderId || !situation.representativePropId) return null;
  if (!situation.invitationText) return null;
  return {
    situation,
    senderId: situation.senderId,
    representativePropId: situation.representativePropId,
    invitationText: situation.invitationText,
  };
}

export class InvitationSession {
  private readonly pool: InvitationCard[];
  private readonly seen = new Set<string>();
  private readonly played = new Set<string>();
  private readonly random: () => number;
  private batch: InvitationCard[] = [];
  private batchesDrawn = 0;

  constructor(
    situations: LearningSituationSummary[],
    random: () => number = Math.random,
  ) {
    this.pool = situations
      .map(toCard)
      .filter((card): card is InvitationCard => card !== null);
    this.random = random;
    this.drawBatch();
  }

  get currentBatch(): InvitationCard[] {
    return [...this.batch];
  }

  get batchNumber(): number {
    return this.batchesDrawn;
  }

  /** Another batch can be drawn: not the third yet, cards remain. */
  get canSwap(): boolean {
    return this.batchesDrawn < MAX_BATCHES && this.unseen().length > 0;
  }

  /** No more swapping: guide the child to the notice board (D04). */
  get mustUseBoard(): boolean {
    return !this.canSwap;
  }

  /** Every card this visit has been played (S6 closing line). */
  get exhausted(): boolean {
    return this.batch.length === 0 && this.unseen().length === 0;
  }

  swapBatch(): InvitationCard[] {
    if (!this.canSwap) return this.currentBatch;
    this.drawBatch();
    return this.currentBatch;
  }

  /** Mark a card played; its slot refills on refillAfterPlay. */
  acceptCard(situationId: string): void {
    const card = this.batch.find((c) => c.situation.id === situationId);
    if (!card) return;
    this.played.add(situationId);
    this.batch = this.batch.filter((c) => c.situation.id !== situationId);
  }

  /**
   * Back at the receiving point after playing (D06): unchosen
   * cards stay, played slots refill from unseen cards, avoiding
   * a goal or sender already on the table when possible.
   */
  refillAfterPlay(): InvitationCard[] {
    const missing = BATCH_SIZE - this.batch.length;
    if (missing > 0) {
      const refill = this.pick(missing, this.batch);
      for (const card of refill) this.seen.add(card.situation.id);
      this.batch = [...this.batch, ...refill];
    }
    return this.currentBatch;
  }

  private unseen(): InvitationCard[] {
    return this.pool.filter((card) => !this.seen.has(card.situation.id));
  }

  private drawBatch(): void {
    this.batch = this.pick(BATCH_SIZE, []);
    if (this.batch.length === 0) return;
    this.batchesDrawn += 1;
    for (const card of this.batch) this.seen.add(card.situation.id);
  }

  /**
   * Pick up to `count` unseen cards, degrading the variety rules
   * in order: different goal and sender, then different sender,
   * then anything left. `onTable` cards count as already chosen
   * for the variety checks (refill after play).
   */
  private pick(count: number, onTable: InvitationCard[]): InvitationCard[] {
    const candidates = this.shuffled(this.unseen());
    const chosen: InvitationCard[] = [];
    const taken = [...onTable];
    const passes: Array<(card: InvitationCard) => boolean> = [
      (card) =>
        taken.every(
          (other) =>
            other.situation.learningGoal !== card.situation.learningGoal &&
            other.senderId !== card.senderId,
        ),
      (card) => taken.every((other) => other.senderId !== card.senderId),
      () => true,
    ];
    for (const pass of passes) {
      for (const card of candidates) {
        if (chosen.length >= count) break;
        if (chosen.includes(card) || !pass(card)) continue;
        chosen.push(card);
        taken.push(card);
      }
    }
    return chosen;
  }

  private shuffled(cards: InvitationCard[]): InvitationCard[] {
    const result = [...cards];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}

export function createInvitationSession(
  situations: LearningSituationSummary[],
  random: () => number = Math.random,
): InvitationSession {
  return new InvitationSession(situations, random);
}
