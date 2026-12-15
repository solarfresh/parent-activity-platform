/**
 * Props domain contract (T21). State is given from outside: the flow
 * owns the material list and each item's state; components only
 * present and report selection. Locked items are truly not tappable,
 * selected items do not emit again. Script-level rules (child taps
 * materials, practice before entering the bowl, choices reflected in
 * the finished snack) live in the script production rules, not here.
 */

export type MaterialState = "available" | "selected" | "locked";

export interface MaterialItem {
  id: string;
  /** Picture shown to the child, e.g. an emoji or symbol. */
  picture: string;
  /** Name spoken aloud; small text is for the co-viewing parent. */
  name: string;
}

export interface MaterialTrayItemProps {
  item: MaterialItem;
  state?: MaterialState;
}

export interface MaterialTrayItemEmits {
  select: [id: string];
}

export interface MaterialTrayProps {
  items: MaterialItem[];
  /** State per material id; missing means available. */
  states?: Record<string, MaterialState>;
}

export interface MaterialTrayEmits {
  select: [id: string];
}

export interface BowlContentsProps {
  /** Materials already put in the bowl, in order. */
  contents: MaterialItem[];
}

export interface SnackPlateProps {
  /** Materials the finished snack is made of. */
  contents: MaterialItem[];
  /** Decoration color chosen by the child, e.g. the heart color. */
  decorationColor?: string;
  finished?: boolean;
}
