import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import LearningSituation
from materials.serializers import LearningSituationWriteSerializer
from materials.utils import upsert_catalog_item
from materials.seed_serializers import (
    LearningSituationSeedSerializer,
    CatalogSeedSerializer,
)

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "situations.json"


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
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(catalog_items)} catalog items, "
            f"{len(situation_items)} situations."))
