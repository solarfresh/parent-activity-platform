"""Shared validation for situation script documents.

One validation path for every way a script enters the database: the seed
import command today, the co-editing write API later (backlog US-004).
Rules decided 2026-12-16 (architecture design page, script and catalog
data format): the format version must be supported, every referenced
catalog id must exist, the start segment must exist, and every segment
jump (``next``, including branch rules and choice options) must land on a
real segment. A document that fails validation is rejected whole; nothing
is written.

The document shape is the player's ScriptData (frontend
``interfaces/flow.ts``, R2a): ``start``, ``words``, ``derivations``,
``associations`` and ``scenes`` of segments. Catalog references are
(kind, id) pairs:

- scene ``backgroundId`` -> background, ``stageMode`` -> stageMode,
  ``characters`` -> character
- segment ``speaker`` -> character, ``action`` -> action,
  ``prop.id`` -> prop, ``effects[].id`` -> effect
- choice option ``itemId`` -> prop (the catalog item the option IS;
  US-105 kind "item"), choice option ``pictureId`` -> prop (a
  decorative picture on a kind "text" option) and material item
  ``picture`` -> prop
- word-table entry ``pictureId`` -> prop; practice word references
  (fixed ``wordId`` and record-mapped values) -> word
- association record keys -> prop (the main item the record hangs
  on) and mapping entry ``propId`` -> prop (A20-3 / US-109)
- derivation outcome ids (``map`` values) -> prop
- scene ``eventIds`` -> story events (missing means no events)
- choice option ``unlockEventIds`` -> story events the option unlocks
  (missing means it unlocks nothing)

Literal prop/effect parameter values are not validated: a parameter may
hold a choice value (for example a sauce id) rather than a catalog id,
and the document does not say which. Record references
(``{"fromRecord": ...}``) name choice records, not catalog ids — but a
segment whose target is resolved from a record at runtime (seek) still
contributes catalog references: the extractor backtracks the record to
the choice segment that wrote it and collects that choice's options as
the possible set (A14 / US-088 D11), so the manifest a script ships
with already holds every item such a segment can land on. US-101's
publication validation shares this same backtracking rule.

Dialogue items (kind "dialogue", A21 / US-110) are not referenced
from script documents: no document position names one, so this
extractor never yields a dialogue pair and the manifest never
lists one. The references that will point at dialogue items live
inside catalog data itself (``data.zhuyin.seek`` in US-111,
``data.zhuyin.hint`` in US-112) and are existence-checked by the
seed validators that own those fields, not here; a dialogue item's
own ``speaker`` reference is likewise checked in its seed batch
(US-110 T02). Loading completeness for dialogue items is the
catalog endpoint's keys mode, which serves them like any kind.
"""

SUPPORTED_FORMAT_VERSIONS = {"1"}


class ScriptValidationError(ValueError):
    """Raised with every problem found, one per line."""


def _next_targets(next_value):
    if isinstance(next_value, str):
        return [next_value]
    if isinstance(next_value, list):
        return [rule.get("next") for rule in next_value if isinstance(rule, dict)]
    return [None]


def _choice_by_record(document):
    """Index choice segments by the record each one writes.

    A segment with ``recordAs`` stores the child's pick under that
    record name; segments that resolve their target from a record
    (``fromRecord``) point back to it. First writer wins — a document
    that writes one record from two choices is ambiguous, and the
    load validation's jump checks are where that gets reported.
    """
    choices = {}
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        for segment in scene.get("segments") or []:
            if isinstance(segment, dict):
                record = segment.get("recordAs")
                if isinstance(record, str) and record \
                        and record not in choices:
                    choices[record] = segment
    return choices


def _record_option_references(document, record_name):
    """The (kind, id) pairs reachable through one record.

    The possible set of a fromRecord consumer: every option of the
    choice segment that wrote the record, by the field that names
    the option's catalog item as its target (``itemId`` -> prop,
    US-105: backtracking follows the item reference, never the
    decorative ``pictureId``). This is the backtracking rule of
    A14 / US-088 D11, shared with US-101's publication validation;
    it is spelled out here instead of relying on the unconditional
    option scan in ``extract_references`` happening to cover the
    same items.
    """
    references = set()
    choice = _choice_by_record(document).get(record_name)
    if choice is not None:
        for option in choice.get("options") or []:
            if isinstance(option, dict):
                item_id = option.get("itemId")
                if isinstance(item_id, str) and item_id:
                    references.add(("prop", item_id))
    return references


def _choice_option_problems(document):
    """US-105 kind/field consistency for choice options.

    Every choice option declares a kind (architecture decision
    2026-12-26): an "item" option IS a catalog item (``itemId``
    required, no ``pictureId`` — its picture comes from the item),
    a "text" option is authored text (no ``itemId``; ``pictureId``
    optional, decorative only). A choice that a seek segment
    resolves through ``fromRecord`` must be all-item, because
    backtracking collects its options' items as the possible set.
    """
    problems = []
    choices = _choice_by_record(document)
    seek_sources = {}  # record name -> a seek segment id using it
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        for segment in scene.get("segments") or []:
            if not isinstance(segment, dict):
                continue
            record_name = segment.get("fromRecord")
            if isinstance(record_name, str) and record_name:
                seek_sources.setdefault(record_name, segment.get("id"))
            if segment.get("type") != "choice":
                continue
            for option in segment.get("options") or []:
                if not isinstance(option, dict):
                    continue
                label = (f"segment {segment.get('id')!r} option "
                         f"{option.get('id')!r}")
                kind = option.get("kind")
                if kind not in ("item", "text"):
                    problems.append(
                        f"{label} must declare kind 'item' or 'text'")
                    continue
                if kind == "item":
                    item_id = option.get("itemId")
                    if not (isinstance(item_id, str) and item_id):
                        problems.append(
                            f"{label} is kind 'item' but has no itemId")
                    if option.get("pictureId") is not None:
                        problems.append(
                            f"{label} is kind 'item' but carries a "
                            f"pictureId (its picture comes from the item)")
                elif option.get("itemId") is not None:
                    problems.append(
                        f"{label} is kind 'text' but carries an itemId")
    for record_name, seek_id in seek_sources.items():
        source = choices.get(record_name)
        if source is None:
            continue
        for option in source.get("options") or []:
            if isinstance(option, dict) \
                    and option.get("kind") != "item":
                problems.append(
                    f"segment {seek_id!r} resolves record "
                    f"{record_name!r} from choice "
                    f"{source.get('id')!r}, whose option "
                    f"{option.get('id')!r} is not kind 'item' "
                    f"(seek sources must be all-item)")
    return problems


def extract_references(document):
    """Return the set of (kind, id) pairs a script document uses."""
    references = set()

    def add(kind, item_id):
        if isinstance(item_id, str) and item_id:
            references.add((kind, item_id))

    for entry in (document.get("words") or {}).values():
        if isinstance(entry, dict):
            add("prop", entry.get("pictureId"))
    associations = document.get("associations")
    if isinstance(associations, dict):
        for main_id, record in associations.items():
            add("prop", main_id)
            if isinstance(record, dict):
                for entry in record.get("mapping") or []:
                    if isinstance(entry, dict):
                        add("prop", entry.get("propId"))
    for derivation in document.get("derivations") or []:
        if isinstance(derivation, dict):
            for outcome in (derivation.get("map") or {}).values():
                add("prop", outcome)
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        add("background", scene.get("backgroundId"))
        add("stageMode", scene.get("stageMode"))
        for character in scene.get("characters") or []:
            add("character", character)
        for layer in scene.get("layers") or []:
            if not isinstance(layer, dict):
                continue
            # Layer kinds name the catalog kind directly, except
            # "picture", whose items are catalog props (the same
            # mapping as the option pictureId below). Layer ids are
            # references in their own right: a picture layer's id may
            # appear nowhere else in the document.
            layer_kind = layer.get("kind")
            if isinstance(layer_kind, str) and layer_kind:
                add("prop" if layer_kind == "picture" else layer_kind,
                    layer.get("id"))
        for segment in scene.get("segments") or []:
            if not isinstance(segment, dict):
                continue
            add("character", segment.get("speaker"))
            add("action", segment.get("action"))
            prop = segment.get("prop")
            if isinstance(prop, dict):
                add("prop", prop.get("id"))
            for effect in segment.get("effects") or []:
                if isinstance(effect, dict):
                    add("effect", effect.get("id"))
            for option in segment.get("options") or []:
                if isinstance(option, dict):
                    # Both fields are direct references in their own
                    # right: itemId is the item the option IS (its
                    # picture loads through the item's media),
                    # pictureId is a decorative picture on a text
                    # option. Backtracking (above) reads itemId only.
                    add("prop", option.get("itemId"))
                    add("prop", option.get("pictureId"))
            # A segment resolving its target from a record (seek's
            # fromRecord) contributes the source choice's whole
            # option set as its possible set (A14 / US-088 D11).
            record_name = segment.get("fromRecord")
            if isinstance(record_name, str) and record_name:
                for kind, item_id in _record_option_references(
                        document, record_name):
                    add(kind, item_id)
            for item in segment.get("items") or []:
                if isinstance(item, dict):
                    add("prop", item.get("picture"))
            word = segment.get("word")
            if isinstance(word, dict):
                add("word", word.get("wordId"))
                for word_id in (word.get("map") or {}).values():
                    add("word", word_id)
    return references


def _format_version_problems(format_version):
    """The formatVersion check, as a problems list like every
    other area below: validate_script_document aggregates the
    areas in a fixed order and raises once."""
    if format_version not in SUPPORTED_FORMAT_VERSIONS:
        return [
            f"unsupported formatVersion: {format_version!r} "
            f"(supported: {sorted(SUPPORTED_FORMAT_VERSIONS)})"]
    return []


def _segment_graph_problems(document):
    """Segment structure and jump targets.

    One traversal collects the segment ids and every jump
    (``next``, including branch rules and choice options), then
    the checks report, in order: malformed scenes / segments,
    duplicate ids, no segments, a missing start segment, and
    jumps to unknown segments.
    """
    problems = []
    segment_ids = []
    jumps = []  # (segment_id, target)
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            problems.append("scene must be an object")
            continue
        for segment in scene.get("segments") or []:
            if not isinstance(segment, dict) or not segment.get("id"):
                problems.append("segment missing required field: id")
                continue
            segment_ids.append(segment["id"])
            if segment.get("type") == "choice":
                for option in segment.get("options") or []:
                    for target in _next_targets(option.get("next")):
                        jumps.append((segment["id"], target))
            elif segment.get("type") != "ending":
                for target in _next_targets(segment.get("next")):
                    jumps.append((segment["id"], target))

    seen = set()
    for segment_id in segment_ids:
        if segment_id in seen:
            problems.append(f"duplicate segment id: {segment_id}")
        seen.add(segment_id)
    if not segment_ids:
        problems.append("script document has no segments")
    start = document.get("start")
    if start not in seen:
        problems.append(f"start segment does not exist: {start!r}")
    for segment_id, target in jumps:
        if target not in seen:
            problems.append(f"segment {segment_id} jumps to unknown segment: {target!r}")
    return problems


def _event_problems(document, event_ids):
    """Story-event references: scene ``eventIds`` and choice
    option ``unlockEventIds`` (shape and existence).

    The option unlock checks keep the reach they had in the
    inline version: they run only for a scene whose eventIds are
    present and well-formed — a scene without eventIds skips them
    along with the rest of the scene's event checks. Widening
    that reach changes which documents are rejected, so it is a
    separate decision, not part of this split.
    """
    problems = []
    known_events = set(event_ids or ())
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        scene_events = scene.get("eventIds")
        if scene_events is None:
            continue
        if not isinstance(scene_events, list) or not all(
                isinstance(event_id, str) and event_id
                for event_id in scene_events):
            problems.append(
                f"scene {scene.get('id')!r} eventIds must be a list of event ids")
            continue
        for event_id in scene_events:
            if event_id not in known_events:
                problems.append(
                    f"scene {scene.get('id')!r} references unknown event id: {event_id}")
        for segment in scene.get("segments") or []:
            if not isinstance(segment, dict):
                continue
            for option in segment.get("options") or []:
                if not isinstance(option, dict):
                    continue
                unlocks = option.get("unlockEventIds")
                if unlocks is None:
                    continue
                if not isinstance(unlocks, list) or not all(
                        isinstance(event_id, str) and event_id
                        for event_id in unlocks):
                    problems.append(
                        f"segment {segment.get('id')!r} option "
                        f"{option.get('id')!r} unlockEventIds must be a "
                        f"list of event ids")
                    continue
                for event_id in unlocks:
                    if event_id not in known_events:
                        problems.append(
                            f"segment {segment.get('id')!r} option "
                            f"{option.get('id')!r} unlocks unknown event "
                            f"id: {event_id}")
    return problems


def _association_problems(document):
    """Association records (A20-3 / US-109 T01): the optional
    top-level ``associations`` object, keyed by the main item's
    catalog id — data bound to the whole script about one item
    (the first case is the house blueprint of 《波波來了》: which
    block goes into which slot, in which order). The one standard
    field so far is the mapping table: each entry names a slot
    key (episode-defined, unique within the record), the prop
    placed in it, and its placement order (a positive integer,
    unique within the table). Identities the table assigns (which
    block is the roof block) are derived from it at the point of
    use, never stored. A document without associations is
    untouched by these checks; reference existence for the main
    item and the mapped props is the unknown-reference check's,
    through ``extract_references``. Storage is the write
    serializer's side of the seam (US-109 T05): the document this
    validator sees still carries ``associations``; the serializer
    splits them into LearningSituationAssociationMapping rows and
    stores the document without them."""
    problems = []
    associations = document.get("associations")
    if associations is None:
        return problems
    if not isinstance(associations, dict):
        return ["associations must be an object keyed by catalog item id"]
    for main_id, record in associations.items():
        label = f"association for item {main_id!r}"
        if not isinstance(record, dict):
            problems.append(f"{label} must be an object")
            continue
        mapping = record.get("mapping")
        if not isinstance(mapping, list):
            problems.append(f"{label} must carry a mapping list")
            continue
        slots = set()
        orders = set()
        for entry in mapping:
            if not isinstance(entry, dict):
                problems.append(f"{label} mapping entries must be objects")
                continue
            slot = entry.get("slot")
            if not (isinstance(slot, str) and slot):
                problems.append(
                    f"{label} mapping entry is missing a slot key")
            elif slot in slots:
                problems.append(
                    f"{label} mapping slot is repeated: {slot!r}")
            else:
                slots.add(slot)
            if not (isinstance(entry.get("propId"), str)
                    and entry.get("propId")):
                problems.append(
                    f"{label} mapping entry for slot {slot!r} "
                    f"is missing a propId")
            order = entry.get("order")
            if not isinstance(order, int) or isinstance(order, bool) \
                    or order < 1:
                problems.append(
                    f"{label} mapping entry for slot {slot!r} "
                    f"order must be a positive integer")
            elif order in orders:
                problems.append(
                    f"{label} mapping order is repeated: {order}")
            else:
                orders.add(order)
    return problems


def _scene_presentation_problems(document):
    """Scene presentation sizes (A20 / US-109 T02, T03): a scene
    may carry ``framingScale``, the multiplier that converts
    world-unit sizes (a prop's ``baseHeight``) into stage-relative
    presented sizes at playback; it is a pure multiplier, so when
    present it must be a positive number, and a scene without it
    sizes its layers directly, as every current scene does. A
    layer's ``height`` follows the same rule — a positive number
    when present; a layer without one is presented from its
    item's baseHeight and the scene's framingScale, which the
    player resolves (and fails loudly on) at playback, since the
    catalog data itself is not this validator's to read."""
    problems = []
    for scene in document.get("scenes") or []:
        if not isinstance(scene, dict):
            continue
        scale = scene.get("framingScale")
        if scale is not None and (
                not isinstance(scale, (int, float))
                or isinstance(scale, bool) or scale <= 0):
            problems.append(
                f"scene {scene.get('id')!r} framingScale must be "
                f"a positive number")
        for layer in scene.get("layers") or []:
            if not isinstance(layer, dict):
                continue
            height = layer.get("height")
            if height is not None and (
                    not isinstance(height, (int, float))
                    or isinstance(height, bool) or height <= 0):
                problems.append(
                    f"scene {scene.get('id')!r} layer "
                    f"{layer.get('id')!r} height must be a positive "
                    f"number")
    return problems


def _unknown_reference_problems(references, catalog_keys):
    """Extracted references that no catalog item provides."""
    return [
        f"references unknown {kind} catalog id: {item_id}"
        for kind, item_id in sorted(references - set(catalog_keys))
    ]


def validate_script_document(document, format_version, catalog_keys, event_ids=None):
    """Validate one script document; return its reference set.

    ``catalog_keys`` is the set of (kind, id) pairs that exist;
    ``event_ids`` is the set of story-event ids that exist (scene
    ``eventIds`` and choice option ``unlockEventIds``; a missing field
    means no events / unlocks nothing).
    Raises ScriptValidationError listing every problem found.
    """
    if not isinstance(document, dict):
        raise ScriptValidationError("script document must be an object")

    problems = []
    problems.extend(_format_version_problems(format_version))
    problems.extend(_segment_graph_problems(document))
    problems.extend(_event_problems(document, event_ids))
    problems.extend(_choice_option_problems(document))
    problems.extend(_association_problems(document))
    problems.extend(_scene_presentation_problems(document))

    references = extract_references(document)
    problems.extend(_unknown_reference_problems(references, catalog_keys))

    if problems:
        raise ScriptValidationError("\n".join(problems))
    return references
