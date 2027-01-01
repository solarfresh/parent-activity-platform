"""Validation for the per-symbol zhuyin teaching data (US-087 T01).

The 37 zhuyin symbols' teaching data lives in the seed catalog, one
block per anchor card item under ``data["zhuyin"]`` (tracker D01/D05):
the symbol's glyph, its position in the standard order, the shape- and
sound-similar glyph groups used for batching, and the seek segment's
data (hotspot, reveal point and stretch, the four dialogue item keys
for the seek lines and the symbol recording key). The anchor word
lives on the item itself as ``data["anchorWord"]``, outside the seek
block.

This validator guards the seed write path. The seed import calls it
on the whole catalog section before anything is written, because the
checks are cross-item: the set must cover exactly the standard 37
glyphs, ``order`` must be a permutation of 1..37, and similarity
groups must reference existing glyphs symmetrically (if A lists B as
shape-similar, B lists A). A batch that carries no zhuyin data at all
passes untouched — small fixture imports share the import command —
but a batch carrying any zhuyin data must carry the complete, valid
set: a partial teaching set is a broken teaching model, not a smaller
one.

Every problem found is collected and reported together, each naming
the catalog item key and the field at fault. The symbol audio key is
checked for presence only: it names a recording served through the
catalog media layer, not a catalog item in this seed. The four seek
line fields name dialogue catalog items by key; this validator checks
their presence and shape, while their existence as dialogue items in
the same batch is the dialogue-aware check's contract.
"""

STANDARD_GLYPHS = tuple("ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ"
                        "ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩ")

_SEEK_LINE_FIELDS = ("reaction", "intro", "found", "guide")


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _check_point(problems, label, point, fields, positive=()):
    if not isinstance(point, dict):
        problems.append(f"{label} must be an object")
        return
    for field in fields:
        value = point.get(field)
        if not _is_number(value):
            problems.append(f"{label}.{field} must be a number")
        elif field in positive:
            if not 0 < value <= 100:
                problems.append(
                    f"{label}.{field} must be in (0, 100], got {value}")
        elif not 0 <= value <= 100:
            problems.append(
                f"{label}.{field} must be in [0, 100], got {value}")


def _check_seek(problems, key, seek):
    label = f"{key}: zhuyin.seek"
    if not isinstance(seek, dict):
        problems.append(f"{label} must be an object")
        return
    _check_point(problems, f"{label}.hotspot", seek.get("hotspot"),
                 ("x", "y", "w", "h"), positive=("w", "h"))
    _check_point(problems, f"{label}.reveal", seek.get("reveal"),
                 ("x", "y"))
    for field in ("revealScaleX", "revealScaleY"):
        if field in seek:
            value = seek[field]
            if not _is_number(value) or value <= 0:
                problems.append(
                    f"{label}.{field} must be a positive number")
    for field in _SEEK_LINE_FIELDS:
        value = seek.get(field)
        if not isinstance(value, str) or not value:
            problems.append(f"{label}.{field} must be a non-empty string")
    symbol_audio = seek.get("symbolAudio")
    if not isinstance(symbol_audio, str) or not symbol_audio:
        problems.append(f"{label}.symbolAudio must be a non-empty string")


def _check_similarity(problems, key, glyph, field, values, by_glyph):
    label = f"{key}: zhuyin.{field}"
    if not isinstance(values, list) or not all(
            isinstance(v, str) for v in values):
        problems.append(f"{label} must be a list of glyph strings")
        return
    for other in values:
        if other == glyph:
            problems.append(f"{label} lists the symbol itself")
        elif other not in STANDARD_GLYPHS:
            problems.append(f"{label} references unknown glyph {other!r}")
        elif other in by_glyph:
            back = by_glyph[other][field]
            if isinstance(back, list) and glyph not in back:
                problems.append(
                    f"{label} lists {other}, but {other}'s {field} "
                    f"does not list {glyph} back")


def validate_zhuyin_teaching_data(catalog_items):
    """Raise ValueError listing every problem in the batch's zhuyin data.

    ``catalog_items`` is the seed's raw catalog section (a list of
    item dicts). Batches without any zhuyin data pass silently.

    Every anchor card must carry its anchor word at
    ``data["anchorWord"]`` (a non-empty string), and no other catalog
    item in the batch may carry that field.
    """
    zhuyin_items = []
    for raw in catalog_items:
        data = raw.get("data")
        if isinstance(data, dict) and "zhuyin" in data:
            zhuyin_items.append(raw)
    if not zhuyin_items:
        return

    problems = []
    by_glyph = {}
    orders = {}
    for raw in zhuyin_items:
        key = raw.get("key") or "<no key>"
        zhuyin = raw["data"]["zhuyin"]
        if not isinstance(zhuyin, dict):
            problems.append(f"{key}: zhuyin must be an object")
            continue
        glyph = zhuyin.get("glyph")
        if not isinstance(glyph, str) or glyph not in STANDARD_GLYPHS:
            problems.append(
                f"{key}: zhuyin.glyph must be one of the standard 37 "
                f"glyphs, got {glyph!r}")
            continue
        if glyph in by_glyph:
            problems.append(f"{key}: duplicate zhuyin.glyph {glyph!r}")
            continue
        by_glyph[glyph] = zhuyin
        anchor_word = raw["data"].get("anchorWord")
        if not isinstance(anchor_word, str) or not anchor_word:
            problems.append(
                f"{key}: anchorWord must be a non-empty string")
        order = zhuyin.get("order")
        if not isinstance(order, int) or isinstance(order, bool):
            problems.append(
                f"{key}: zhuyin.order must be an integer, got {order!r}")
        elif order in orders:
            problems.append(
                f"{key}: zhuyin.order {order} is also used by "
                f"{orders[order]}")
        else:
            orders[order] = key
        _check_seek(problems, key, zhuyin.get("seek"))

    missing = [g for g in STANDARD_GLYPHS if g not in by_glyph]
    if missing:
        problems.append(
            "zhuyin data is missing glyphs: " + ", ".join(missing))
    if not missing and sorted(orders) != list(range(1, 38)):
        problems.append(
            "zhuyin.order values must be a permutation of 1..37, got "
            + ", ".join(str(o) for o in sorted(orders)))

    for raw in zhuyin_items:
        key = raw.get("key") or "<no key>"
        zhuyin = raw["data"]["zhuyin"]
        if not isinstance(zhuyin, dict):
            continue
        glyph = zhuyin.get("glyph")
        if glyph not in by_glyph:
            continue
        for field in ("shapeSimilar", "soundSimilar"):
            _check_similarity(
                problems, key, glyph, field, zhuyin.get(field), by_glyph)

    zhuyin_identities = {id(raw) for raw in zhuyin_items}
    for raw in catalog_items:
        if id(raw) in zhuyin_identities:
            continue
        data = raw.get("data")
        if isinstance(data, dict) and "anchorWord" in data:
            key = raw.get("key") or "<no key>"
            problems.append(
                f"{key}: anchorWord is only allowed on anchor cards")

    if problems:
        raise ValueError(
            "invalid zhuyin teaching data:\n- " + "\n- ".join(problems))
