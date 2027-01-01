"""Validation for word composition data (US-107 T02).

A word catalog item carries its composition under ``data["word"]``
(architecture issue A20, tracker D01): ``symbols`` — the ordered
zhuyin symbols the word is built from, written as glyphs carrying
their tone marks — and ``pictureId`` — the id of the prop item
carrying the picture the word is practiced with — and no other
fields, neither inside ``data["word"]`` nor alongside it in ``data``.

This validator guards the seed write path, alongside the zhuyin
teaching-data and dialogue validators: the seed import calls it on
the whole catalog section before anything is written, because the
checks are cross-item (``pictureId`` must resolve within the batch).
A batch that carries no word items at all passes untouched — small
fixture imports share the import command.

A symbol entry is written as one or more glyphs — a medial-plus-final
combination such as ㄧㄥ is a single entry — plus a trailing tone
mark; every glyph in the entry must be one of the standard 37. The
glyph set is the zhuyin validator's ``STANDARD_GLYPHS``, imported
rather than copied so the two validators cannot drift apart.
``pictureId`` stores the target item's id (unlike dialogue speakers,
which are written as keys), so no resolution step follows validation.

Every problem found is collected and reported together, each naming
the catalog item key and the field at fault.
"""

from materials.models import CatalogItem
from materials.utils.zhuyin_teaching_data import STANDARD_GLYPHS

_FIELDS = ("symbols", "pictureId")
_TONE_MARKS = "ˊˇˋ˙"
_KNOWN_KINDS = frozenset(CatalogItem.Kind.values)


def _is_non_empty_string(value):
    return isinstance(value, str) and value != ""


def _glyphs_of(symbol):
    return symbol.rstrip(_TONE_MARKS)


def validate_word_data(catalog_items):
    problems = []
    by_id = {}
    for raw in catalog_items:
        item_id = raw.get("id")
        if isinstance(item_id, str) and item_id:
            by_id[item_id] = raw
    for raw in catalog_items:
        key = raw.get("key") or "<no key>"
        data = raw.get("data")
        if raw.get("kind") != "word":
            # Placement is judged among known kinds only: an unknown
            # kind is the seed serializer's own kind check to reject,
            # and it must surface as that error, not as a word-data
            # problem.
            if (raw.get("kind") in _KNOWN_KINDS
                    and isinstance(data, dict) and "word" in data):
                problems.append(
                    f"{key}: data.word is only allowed on word items")
            continue
        label = f"{key}: word"
        if not isinstance(data, dict):
            problems.append(f"{label} data must be an object")
            continue
        extra_data = sorted(set(data) - {"word"})
        if extra_data:
            problems.append(
                f"{label} data has unsupported fields: "
                + ", ".join(extra_data))
        word = data.get("word")
        if not isinstance(word, dict):
            problems.append(f"{label} must be an object")
            continue
        extra = sorted(set(word) - set(_FIELDS))
        if extra:
            problems.append(
                f"{label} has unsupported fields: " + ", ".join(extra))
        symbols = word.get("symbols")
        if not isinstance(symbols, list) or not symbols:
            problems.append(f"{label}.symbols must be a non-empty list")
        else:
            for symbol in symbols:
                if not _is_non_empty_string(symbol):
                    problems.append(
                        f"{label}.symbols entries must be "
                        "non-empty strings")
                elif (not _glyphs_of(symbol)
                        or any(glyph not in STANDARD_GLYPHS
                               for glyph in _glyphs_of(symbol))):
                    problems.append(
                        f"{label}.symbols entry {symbol!r} is not "
                        "made of standard zhuyin glyphs")
        picture_id = word.get("pictureId")
        if not _is_non_empty_string(picture_id):
            problems.append(
                f"{label}.pictureId must be a non-empty string")
        else:
            target = by_id.get(picture_id)
            if target is None:
                problems.append(
                    f"{label}.pictureId references unknown catalog "
                    f"item id {picture_id!r}")
            elif target.get("kind") != "prop":
                # The pictureId names the prop item carrying the
                # word's picture (the same reference the script's
                # words table uses for the practice track). The A20
                # decision record said "anchor card", but the seed's
                # words picture story props, not anchor cards; the
                # check follows the data model — a picture lives on a
                # prop, so any other kind is a wrong reference
                # (tracker D03).
                problems.append(
                    f"{label}.pictureId must reference a prop item, "
                    f"got kind {target.get('kind')!r} for key "
                    f"{target.get('key')!r}")
    if problems:
        raise ValueError(
            "invalid word data:\n- " + "\n- ".join(problems))
