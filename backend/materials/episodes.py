"""Write path for episodes and vocabulary, shared by seed import and the
future co-editing write API.

An episode is written as a whole document: validation runs first (see
script_validation), then the row and its derived reference index are
updated in one transaction. Rewriting identical content keeps the
revision; any change to title, status, format version or document bumps
it, so a later whole-document write can detect a concurrent edit by
revision mismatch instead of silently overwriting it.
"""

from django.core.exceptions import ValidationError
from django.db import transaction

from .models import Episode, EpisodeVocabularyReference, Event, Location, VocabularyItem
from .script_validation import ScriptValidationError, validate_script_document


def upsert_vocabulary(kind, item_id, name, status, data=None):
    item, _ = VocabularyItem.objects.update_or_create(
        id=item_id,
        defaults={"kind": kind, "name": name, "status": status,
                  "data": data or {}})
    return item


def upsert_episode(episode_id, title, status, format_version, document, location_id):
    """Validate and store one episode; return the Episode row.

    Raises ScriptValidationError before writing anything when the
    document references unknown vocabulary or story events, jumps to an
    unknown segment,
    or carries an unsupported format version, and when ``location_id``
    is missing or names no known town-map location. Ids are UUIDs;
    a malformed id is reported the same way, never defaulted.
    """
    if not location_id:
        raise ScriptValidationError(f"episode {episode_id!r} is missing its location")
    try:
        location = Location.objects.filter(id=location_id).first()
    except (ValidationError, ValueError):
        location = None
    if location is None:
        raise ScriptValidationError(
            f"episode {episode_id!r} references unknown location {location_id!r}")
    vocabulary = {(item.kind, str(item.id)): item
                  for item in VocabularyItem.objects.all()}
    references = validate_script_document(
        document, format_version, set(vocabulary),
        {str(event_id) for event_id in Event.objects.values_list("id", flat=True)})
    with transaction.atomic():
        episode = Episode.objects.filter(id=episode_id).first()
        if episode is None:
            episode = Episode.objects.create(
                id=episode_id, title=title, location=location, status=status,
                format_version=format_version, script=document)
        elif (episode.title, episode.location_id, episode.status,
              episode.format_version, episode.script) != (
                title, location.id, status, format_version, document):
            episode.title = title
            episode.location = location
            episode.status = status
            episode.format_version = format_version
            episode.script = document
            episode.revision += 1
            episode.save()
        EpisodeVocabularyReference.objects.filter(episode=episode).exclude(
            vocabulary__in=[vocabulary[key] for key in references]).delete()
        for key in references:
            EpisodeVocabularyReference.objects.get_or_create(
                episode=episode, vocabulary=vocabulary[key])
    return episode
