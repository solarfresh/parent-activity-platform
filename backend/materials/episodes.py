"""Write path for episodes and vocabulary, shared by seed import and the
future co-editing write API.

An episode is written as a whole document: validation runs first (see
script_validation), then the row and its derived reference index are
updated in one transaction. Rewriting identical content keeps the
revision; any change to title, status, format version or document bumps
it, so a later whole-document write can detect a concurrent edit by
revision mismatch instead of silently overwriting it.
"""

from django.db import transaction

from .models import Episode, EpisodeVocabularyReference, Location, VocabularyItem
from .script_validation import ScriptValidationError, validate_script_document


def upsert_vocabulary(kind, vocab_id, name, status, data=None):
    item, _ = VocabularyItem.objects.update_or_create(
        kind=kind, vocab_id=vocab_id,
        defaults={"name": name, "status": status, "data": data or {}})
    return item


def upsert_episode(slug, title, status, format_version, document, location_slug):
    """Validate and store one episode; return the Episode row.

    Raises ScriptValidationError before writing anything when the
    document references unknown vocabulary, jumps to an unknown segment,
    or carries an unsupported format version, and when ``location_slug``
    is missing or names no known town-map location.
    """
    if not location_slug:
        raise ScriptValidationError(f"episode {slug!r} is missing its location")
    location = Location.objects.filter(slug=location_slug).first()
    if location is None:
        raise ScriptValidationError(
            f"episode {slug!r} references unknown location {location_slug!r}")
    vocabulary = {(item.kind, item.vocab_id): item for item in VocabularyItem.objects.all()}
    references = validate_script_document(document, format_version, set(vocabulary))
    with transaction.atomic():
        episode = Episode.objects.filter(slug=slug).first()
        if episode is None:
            episode = Episode.objects.create(
                slug=slug, title=title, location=location, status=status,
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
