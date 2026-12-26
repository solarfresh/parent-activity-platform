import { fillRecord } from "@/state/interactiveCartoonState";
import type {
  PlaybackLine,
  ReactionSegmentHost,
} from "@/interfaces/playback";

/** Reaction module (US-090): a reaction exists because of
 *  what the child just did, so its text is resolved against
 *  the records at enter — `{key}` placeholders fill with the
 *  recorded choice's label. That resolution is the module's
 *  whole job, and it is what separates a reaction from a
 *  line (a line never reads the records to decide its
 *  content; the joint US-090/US-093 minimal shape).
 *
 *  The module has no view and no in-progress state: playback,
 *  the bubble, continuation and replay are the core's line
 *  machinery, shared with line segments. It meets the core
 *  at the three hooks like every module — enter resolves and
 *  hands over the line; the segment's end is its line's end,
 *  which the playback head itself observes, so there is no
 *  end notice to send; leave has nothing of the module's own
 *  to drop. */
export function useReactionSegment(host: ReactionSegmentHost) {
  /** Enter hook: resolve the reaction's text against the
   *  records as they stand now and hand the core the line. */
  function enter() {
    const item = host.current();
    if (!item || item.segment.type !== "reaction") return;
    const segment = item.segment;
    const line: PlaybackLine = {
      speakerId: segment.speaker,
      text: fillRecord(
        segment.text,
        host.records(),
        host.recordLabels(),
      ),
      audioKey: segment.audio,
    };
    host.setLine(line);
  }

  /** Leave hook: nothing of the module's own is in progress
   *  — the line it resolved belongs to the core, which
   *  clears it on the segment change. */
  function leave() {}

  return { enter, leave };
}
