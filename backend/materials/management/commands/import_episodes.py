import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.episodes import upsert_episode, upsert_vocabulary
from materials.models import Episode, VocabularyItem
from materials.script_validation import ScriptValidationError

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "episodes.json"


class Command(BaseCommand):
    help = (
        "Import episode scripts and their vocabulary from episodes.json "
        "(idempotent upsert). Separate from import_slice: slice materials "
        "and episode scripts have different lifecycles, and episodes go "
        "through the shared script validation (unknown vocabulary id, "
        "invalid jump or unsupported format version fails the whole "
        "import and writes nothing)."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        try:
            with transaction.atomic():
                for item in data.get("vocabulary", []):
                    if item.get("kind") not in VocabularyItem.Kind.values:
                        raise CommandError(f"unknown vocabulary kind: {item.get('kind')!r}")
                    if item.get("status", "published") not in VocabularyItem.Status.values:
                        raise CommandError(f"unknown vocabulary status: {item.get('status')!r}")
                    upsert_vocabulary(
                        item["kind"], item["id"], item["name"],
                        item.get("status", "published"), item.get("data"))
                for item in data.get("episodes", []):
                    if item.get("status", "published") not in Episode.Status.values:
                        raise CommandError(f"unknown episode status: {item.get('status')!r}")
                    # The script document surface is camelCase (T04c);
                    # the old snake_case key is not read as a fallback,
                    # so a stale document fails loudly instead of
                    # importing under a second naming set.
                    if "formatVersion" not in item:
                        raise CommandError(
                            f"episode {item.get('id')!r} is missing required "
                            "field: formatVersion")
                    upsert_episode(
                        item["id"], item["title"], item.get("status", "published"),
                        item["formatVersion"], item["script"],
                        item.get("location"))
        except ScriptValidationError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(data.get('vocabulary', []))} vocabulary items, "
            f"{len(data.get('episodes', []))} episodes."))
