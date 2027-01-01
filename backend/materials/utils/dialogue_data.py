"""Validation for reusable dialogue lines (US-110 T02).

A dialogue catalog item carries one reusable spoken line under
``data["dialogue"]`` (architecture issue A21): ``speaker`` — who says
the line — and ``text`` — the line itself — and no other fields. In
the seed the speaker is written as the speaking character item's
catalog key; the stored form is that item's UUID, so the seed import
resolves key to id after validation (see ``resolve_dialogue_speakers``).

This validator guards the seed write path, alongside the zhuyin
teaching-data validator: the seed import calls it on the whole
catalog section before anything is written. A batch that carries no
dialogue items at all passes untouched — small fixture imports share
the import command. Speaker existence is checked within the batch
only: a batch carrying dialogue items must carry their speakers, the
same whole-section stance as the zhuyin validator.

The label check is the A21 double-entry guard: a dialogue item whose
seed package carries an ``audio`` media file must carry a media label
for that file, and the label must equal ``text`` exactly — the label
is the human-checked copy of the line, ``text`` is what the program
reads, and the two disagreeing means one of them is wrong. An item
without an audio file yet (the recording comes later) has nothing to
check against and passes.

Every problem found is collected and reported together, each naming
the catalog item key and the field at fault.
"""

_FIELDS = ("speaker", "text")


def _is_non_empty_string(value):
    return isinstance(value, str) and value != ""


def validate_dialogue_data(catalog_items, media_labels, media_files):
    problems = []
    by_key = {}
    for raw in catalog_items:
        key = raw.get("key")
        if isinstance(key, str) and key:
            by_key[key] = raw
    for raw in catalog_items:
        if raw.get("kind") != "dialogue":
            continue
        key = raw.get("key") or "<no key>"
        label = f"{key}: dialogue"
        data = raw.get("data")
        dialogue = data.get("dialogue") if isinstance(data, dict) else None
        if not isinstance(dialogue, dict):
            problems.append(f"{label} must be an object")
            continue
        extra = sorted(set(dialogue) - set(_FIELDS))
        if extra:
            problems.append(
                f"{label} has unsupported fields: " + ", ".join(extra))
        speaker = dialogue.get("speaker")
        if not _is_non_empty_string(speaker):
            problems.append(f"{label}.speaker must be a non-empty string")
        else:
            target = by_key.get(speaker)
            if target is None:
                problems.append(
                    f"{label}.speaker references unknown catalog key "
                    f"{speaker!r}")
            elif target.get("kind") != "character":
                problems.append(
                    f"{label}.speaker must reference a character item, "
                    f"got kind {target.get('kind')!r} for key {speaker!r}")
        text = dialogue.get("text")
        if not _is_non_empty_string(text):
            problems.append(f"{label}.text must be a non-empty string")
        audio_name = f"{key}/audio"
        if audio_name in media_files:
            media_label = media_labels.get(audio_name)
            if media_label is None:
                problems.append(
                    f"{label} has an audio media file but no label; "
                    "the audio label must repeat the line text")
            elif _is_non_empty_string(text) and media_label != text:
                problems.append(
                    f"{label} audio label does not match text: "
                    f"{media_label!r} != {text!r}")
    if problems:
        raise ValueError(
            "invalid dialogue data:\n- " + "\n- ".join(problems))


def resolve_dialogue_speakers(catalog_items):
    """Rewrite each dialogue item's seed speaker key to the item id.

    Runs after validation, so every speaker key is known to resolve
    to a character item in the batch; an unresolvable key here is a
    programming error, not seed data to report, and raises.
    """
    by_key = {raw.get("key"): raw for raw in catalog_items}
    for raw in catalog_items:
        if raw.get("kind") != "dialogue":
            continue
        dialogue = raw["data"]["dialogue"]
        target = by_key.get(dialogue["speaker"])
        if target is None:
            raise ValueError(
                f"{raw.get('key')}: dialogue.speaker references unknown "
                f"catalog key {dialogue['speaker']!r}")
        dialogue["speaker"] = str(target["id"])
