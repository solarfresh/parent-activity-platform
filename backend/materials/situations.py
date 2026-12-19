"""Write path for situations and vocabulary, shared by seed import and the
future co-editing write API.

A situation is written as a whole document: validation runs first (see
script_validation), then the row and its derived reference index are
updated in one transaction. Rewriting identical content keeps the
revision; any change to name, learning goal, title, status, format
version, sort order or document bumps
it, so a later whole-document write can detect a concurrent edit by
revision mismatch instead of silently overwriting it.
"""

from django.core.exceptions import ValidationError
from django.db import transaction

from .models import LearningSituation, LearningSituationVocabularyReference, Event, Location, VocabularyItem
from .script_validation import ScriptValidationError, validate_script_document


def upsert_vocabulary(kind, item_id, name, status, data=None):
    item, _ = VocabularyItem.objects.update_or_create(
        id=item_id,
        defaults={"kind": kind, "name": name, "status": status,
                  "data": data or {}})
    return item


def upsert_situation(situation_id, name, learning_goal, title, status,
                     format_version, document, location_id, sort_order=0):
    """Validate and store one situation; return the LearningSituation row.

    Raises ScriptValidationError before writing anything when the
    document references unknown vocabulary or story events, jumps to an
    unknown segment,
    or carries an unsupported format version, and when ``location_id``
    is missing or names no known town-map location. Ids are UUIDs;
    a malformed id is reported the same way, never defaulted.
    """
    if status == LearningSituation.Status.PUBLISHED and not learning_goal:
        raise ScriptValidationError(
            f"situation {situation_id!r} is published without a learning goal")
    if not location_id:
        raise ScriptValidationError(f"situation {situation_id!r} is missing its location")
    try:
        location = Location.objects.filter(id=location_id).first()
    except (ValidationError, ValueError):
        location = None
    if location is None:
        raise ScriptValidationError(
            f"situation {situation_id!r} references unknown location {location_id!r}")
    vocabulary = {(item.kind, str(item.id)): item
                  for item in VocabularyItem.objects.all()}
    references = validate_script_document(
        document, format_version, set(vocabulary),
        {str(event_id) for event_id in Event.objects.values_list("id", flat=True)})
    with transaction.atomic():
        situation = LearningSituation.objects.filter(id=situation_id).first()
        if situation is None:
            situation = LearningSituation.objects.create(
                id=situation_id, name=name, learning_goal=learning_goal,
                title=title, location=location, status=status,
                format_version=format_version, script=document,
                sort_order=sort_order)
        elif (situation.name, situation.learning_goal, situation.title,
              situation.location_id, situation.status,
              situation.format_version, situation.script,
              situation.sort_order) != (
                name, learning_goal, title, location.id, status,
                format_version, document, sort_order):
            situation.name = name
            situation.learning_goal = learning_goal
            situation.title = title
            situation.location = location
            situation.status = status
            situation.format_version = format_version
            situation.script = document
            situation.sort_order = sort_order
            situation.revision += 1
            situation.save()
        LearningSituationVocabularyReference.objects.filter(situation=situation).exclude(
            vocabulary__in=[vocabulary[key] for key in references]).delete()
        for key in references:
            LearningSituationVocabularyReference.objects.get_or_create(
                situation=situation, vocabulary=vocabulary[key])
    return situation
