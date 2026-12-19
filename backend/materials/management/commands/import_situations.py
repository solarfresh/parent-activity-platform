import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.situations import upsert_situation, upsert_vocabulary
from materials.script_validation import ScriptValidationError
from materials.seed_serializers import (
    LearningSituationSeedSerializer,
    VocabularySeedSerializer,
)

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "situations.json"


class Command(BaseCommand):
    help = (
        "Import situation scripts and their vocabulary from situations.json "
        "(idempotent upsert). Separate from import_slice: slice materials "
        "and situation scripts have different lifecycles, and situations go "
        "through the shared script validation (unknown vocabulary id, "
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
        # reference validation needs this batch's vocabulary already
        # written, so the batch cannot be fully validated first.
        # Any failure rolls the whole batch back.
        vocabulary_items = VocabularySeedSerializer.section_items(data)
        situation_items = LearningSituationSeedSerializer.section_items(data)
        try:
            with transaction.atomic():
                seen_ids = set()
                for raw in vocabulary_items:
                    item = VocabularySeedSerializer.validate_item(raw, seen_ids)
                    upsert_vocabulary(
                        item["kind"], item["id"], item["name"],
                        item["status"], item["data"])
                seen_ids = set()
                for raw in situation_items:
                    item = LearningSituationSeedSerializer.validate_item(raw, seen_ids)
                    upsert_situation(
                        item["id"], item["name"], item["learningGoal"],
                        item["title"], item["status"],
                        item["formatVersion"], item["script"],
                        item["location"], item["sortOrder"])
        except ScriptValidationError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(vocabulary_items)} vocabulary items, "
            f"{len(situation_items)} situations."))
