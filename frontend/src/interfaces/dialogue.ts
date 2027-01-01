/** A reusable dialogue line resolved from its catalog item
 *  (kind "dialogue"): who speaks it, the text, and the
 *  recording the item carries under the fixed name "audio".
 *  audioUrl is null while the item carries no recording yet —
 *  a dialogue item may be created before its recording lands;
 *  the text is the line either way. */
export interface DialogueLine {
  speakerKey: string;
  text: string;
  audioUrl: string | null;
}
