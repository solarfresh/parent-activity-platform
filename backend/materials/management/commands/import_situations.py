import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import CatalogItem, LearningSituation
from materials.serializers import LearningSituationWriteSerializer
from materials.utils import store_catalog_media, upsert_catalog_item

from materials.utils.zhuyin_teaching_data import (
    validate_zhuyin_teaching_data,
)
from materials.utils.dialogue_data import (
    resolve_dialogue_speakers,
    validate_dialogue_data,
)
from materials.utils.word_data import validate_word_data
from materials.utils.prop_data import validate_prop_data
from materials.seed_serializers import (
    LearningSituationSeedSerializer,
    CatalogSeedSerializer,
)

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "situations.json"


def _media_index(media_dir):
    """Read the seed package's media labels and file names.

    Returns (labels, files): labels is the media/labels.json mapping
    ({} when absent), files the set of "<catalog key>/<media name>"
    for every file the package carries. The dialogue validator checks
    audio labels against line text before anything is written, so it
    needs this index up front; _import_media re-uses the labels.
    """
    labels = {}
    files = set()
    if not media_dir.is_dir():
        return labels, files
    labels_path = media_dir / "labels.json"
    if labels_path.is_file():
        labels = json.loads(labels_path.read_text(encoding="utf-8"))
    for key_dir in sorted(media_dir.iterdir()):
        if not key_dir.is_dir():
            continue
        for media_file in sorted(key_dir.iterdir()):
            if media_file.is_file():
                files.add(f"{key_dir.name}/{media_file.stem}")
    return labels, files


def _import_media(media_dir, labels=None):
    """Store the package's media files on their catalog items.

    The package carries media next to the seed file as
    ``media/<catalog key>/<name>.<ext>`` (US-097 D05: files enter
    through the import package). Every key is resolved before
    anything is stored: an unknown key fails the whole import with
    the offending keys and files named, never a silent skip. A
    package without a media directory imports as before.

    Media descriptions ride in ``media/labels.json`` as
    ``{"<catalog key>/<name>": "<label>"}`` (US-079 T02): a file
    with an entry is stored with that label, a file without one
    gets none — labels are optional for every media kind, so a
    missing entry or a missing labels.json never fails the import,
    and entries that match no file are ignored.
    """
    if not media_dir.is_dir():
        return 0
    if labels is None:
        labels = {}
        labels_path = media_dir / "labels.json"
        if labels_path.is_file():
            labels = json.loads(labels_path.read_text(encoding="utf-8"))
    plan = []
    unknown = []
    for key_dir in sorted(media_dir.iterdir()):
        if not key_dir.is_dir():
            continue
        item = CatalogItem.objects.filter(key=key_dir.name).first()
        for media_file in sorted(key_dir.iterdir()):
            if not media_file.is_file():
                continue
            if item is None:
                unknown.append(f"{key_dir.name}/{media_file.name}")
            else:
                plan.append((item, media_file))
    if unknown:
        raise CommandError(
            "media files reference unknown catalog keys: "
            + ", ".join(unknown))
    for item, media_file in plan:
        store_catalog_media(
            item, media_file.stem,
            media_file.read_bytes(), media_file.suffix,
            label=labels.get(f"{item.key}/{media_file.stem}"))
    return len(plan)


class Command(BaseCommand):
    help = (
        "Import situation scripts and their catalog from situations.json "
        "(idempotent upsert). Separate from import_slice: slice materials "
        "and situation scripts have different lifecycles, and situations go "
        "through the shared script validation (unknown catalog id, "
        "invalid jump or unsupported format version fails the whole "
        "import and writes nothing)."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        # Section shape is checked up front (a missing section is an
        # error, not an empty import), but item validation stays
        # interleaved with writing inside one transaction: situation
        # reference validation needs this batch's catalog already
        # written, so the batch cannot be fully validated first.
        # Any failure rolls the whole batch back.
        catalog_items = CatalogSeedSerializer.section_items(data)
        situation_items = LearningSituationSeedSerializer.section_items(data)
        # Zhuyin teaching data is validated as a whole section before
        # the transaction opens: its checks are cross-item (the full
        # 37-glyph set, order permutation, symmetric similarity
        # groups — US-087 D05), so they cannot ride the per-item
        # serializer validation inside the batch.
        try:
            validate_zhuyin_teaching_data(catalog_items)
        except ValueError as error:
            raise CommandError(str(error)) from error
        # Dialogue lines are validated as a whole section too, before
        # the transaction opens (US-110 T02): speaker references are
        # cross-item, and the audio label check needs the media
        # package's index, which is read here for that purpose and
        # re-used by _import_media below. Validation also fixes the
        # seed form of the speaker (a catalog key) before the stored
        # form (the item id) is resolved onto the items.
        media_dir = Path(options["path"]).parent / "media"
        media_labels, media_files = _media_index(media_dir)
        try:
            validate_dialogue_data(catalog_items, media_labels, media_files)
        except ValueError as error:
            raise CommandError(str(error)) from error
        resolve_dialogue_speakers(catalog_items)
        # Word composition is validated as a whole section too
        # (US-107 T02): pictureId references are cross-item, and the
        # data.word shape gets its single formal definition here
        # rather than in the per-item serializer.
        try:
            validate_word_data(catalog_items)
        except ValueError as error:
            raise CommandError(str(error)) from error
        # Prop proportion data likewise (US-109 T02): baseHeight is
        # an optional field on prop items, but when present its
        # shape is defined once, here.
        try:
            validate_prop_data(catalog_items)
        except ValueError as error:
            raise CommandError(str(error)) from error
        with transaction.atomic():
            seen_ids = set()
            seen_keys = set()
            for raw in catalog_items:
                item = CatalogSeedSerializer.validate_item(
                    raw, seen_ids, seen_keys)
                upsert_catalog_item(
                    item["kind"], item["id"], item["name"],
                    item["status"], item["data"], key=item["key"])
            seen_ids = set()
            for raw in situation_items:
                item = LearningSituationSeedSerializer.validate_item(raw, seen_ids)
                # The seed envelope is camelCase like the API, so the
                # validated item feeds the shared write serializer
                # directly; reference and script validation happen
                # there, inside this transaction.
                existing = LearningSituation.objects.filter(
                    id=item["id"]).first()
                serializer = LearningSituationWriteSerializer(
                    instance=existing,
                    data={key: value for key, value in item.items()
                          if key != "id"})
                if not serializer.is_valid():
                    field, errors = next(iter(serializer.errors.items()))
                    label = item.get("name") or item.get("title") or item["id"]
                    raise CommandError(
                        f"situations item {label!r} field {field!r}: "
                        f"{errors[0]}")
                serializer.save(id=item["id"])
            # Media last, inside the same transaction: the files
            # belong to catalog items this batch (or an earlier one)
            # wrote, and an unknown key must roll the whole import
            # back like any other seed error. Files already written
            # to storage by a rolled-back batch are content-addressed,
            # so they stay harmless and are reused by the next import.
            media_count = _import_media(media_dir, media_labels)
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(catalog_items)} catalog items, "
            f"{len(situation_items)} situations, "
            f"{media_count} media files."))
