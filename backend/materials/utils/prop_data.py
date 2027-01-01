"""Validation for prop proportion data (A20 / US-109 T02).

A prop catalog item may carry ``baseHeight`` in its data: the
item's height in world units, stored as an absolute value (the
anchor is Buzto's standing head height = 100, ears excluded).
The name marks the quantity only — height — with the world-unit
baseline defined here, per the proportion naming discipline.
Width is never stored; it derives from the picture's aspect
ratio. A prop without ``baseHeight`` is sized by the scene
layer directly, as every current prop is; a prop with one is
presented at ``baseHeight`` converted by the scene's framing
scale at playback (the presented size itself is derived, never
stored).

This validator guards the seed write path alongside the other
catalog data validators. The check is small — the field, when
present, must be a positive number, and only prop items may
carry it — but it gets its single formal definition here rather
than in the per-item serializer, like the word shape before it.
Placement is judged among known kinds only: an unknown kind is
the seed serializer's own kind check to reject. A batch whose
items carry no ``baseHeight`` at all passes untouched.

Every problem found is collected and reported together, each
naming the catalog item key and the field at fault.
"""

from materials.models import CatalogItem

_KNOWN_KINDS = frozenset(CatalogItem.Kind.values)


def _is_positive_number(value):
    return isinstance(value, (int, float)) \
        and not isinstance(value, bool) and value > 0


def validate_prop_data(catalog_items):
    problems = []
    for raw in catalog_items:
        key = raw.get("key") or "<no key>"
        data = raw.get("data")
        if not isinstance(data, dict) or "baseHeight" not in data:
            continue
        if raw.get("kind") != "prop":
            # Placement is judged among known kinds only: an unknown
            # kind is the seed serializer's own kind check to reject,
            # and it must surface as that error, not as a prop-data
            # problem.
            if raw.get("kind") in _KNOWN_KINDS:
                problems.append(
                    f"catalog item {key}: baseHeight belongs to prop "
                    f"items, not kind {raw.get('kind')!r}")
            continue
        if not _is_positive_number(data["baseHeight"]):
            problems.append(
                f"catalog item {key}: data.baseHeight must be a "
                f"positive number (a height in world units)")
    if problems:
        raise ValueError("\n".join(problems))
