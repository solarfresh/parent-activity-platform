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
``interfaces/flow.ts``, R2a): ``start``, ``words``, ``derivations`` and
``scenes`` of segments. Catalog references are (kind, id) pairs:

- scene ``backgroundId`` -> background, ``stageMode`` -> stageMode,
  ``characters`` -> character
- segment ``speaker`` -> character, ``action`` -> action,
  ``prop.id`` -> prop, ``effects[].id`` -> effect
- choice option ``pictureId`` and material item ``picture`` -> prop
- word-table entry ``pictureId`` -> prop; practice word references
  (fixed ``wordId`` and record-mapped values) -> word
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
    choice segment that wrote the record, by the field the options
    use to name their catalog item (``pictureId`` -> prop). This is
    the backtracking rule of A14 / US-088 D11, shared with US-101's
    publication validation; it is spelled out here instead of
    relying on the unconditional option scan in
    ``extract_references`` happening to cover the same items.
    """
    references = set()
    choice = _choice_by_record(document).get(record_name)
    if choice is not None:
        for option in choice.get("options") or []:
            if isinstance(option, dict):
                picture_id = option.get("pictureId")
                if isinstance(picture_id, str) and picture_id:
                    references.add(("prop", picture_id))
    return references


def extract_references(document):
    """Return the set of (kind, id) pairs a script document uses."""
    references = set()

    def add(kind, item_id):
        if isinstance(item_id, str) and item_id:
            references.add((kind, item_id))

    for entry in (document.get("words") or {}).values():
        if isinstance(entry, dict):
            add("prop", entry.get("pictureId"))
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


def validate_script_document(document, format_version, catalog_keys, event_ids=None):
    """Validate one script document; return its reference set.

    ``catalog_keys`` is the set of (kind, id) pairs that exist;
    ``event_ids`` is the set of story-event ids that exist (scene
    ``eventIds`` and choice option ``unlockEventIds``; a missing field
    means no events / unlocks nothing).
    Raises ScriptValidationError listing every problem found.
    """
    problems = []
    if format_version not in SUPPORTED_FORMAT_VERSIONS:
        problems.append(
            f"unsupported formatVersion: {format_version!r} "
            f"(supported: {sorted(SUPPORTED_FORMAT_VERSIONS)})")
    if not isinstance(document, dict):
        raise ScriptValidationError("script document must be an object")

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

    references = extract_references(document)
    for kind, item_id in sorted(references - set(catalog_keys)):
        problems.append(f"references unknown {kind} catalog id: {item_id}")

    if problems:
        raise ScriptValidationError("\n".join(problems))
    return references
