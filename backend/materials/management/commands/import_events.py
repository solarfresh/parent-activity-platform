import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from materials.models import Event
from materials.seed_serializers import EventSeedSerializer

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "events.json"


class Command(BaseCommand):
    help = (
        "Import story events from events.json (idempotent upsert by "
        "UUID id). Separate from import_situations and import_locations: "
        "events are world structure that script continuity unlocks, "
        "not situation scripts or map places."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        # Validate the whole batch before writing anything: a
        # missing or malformed world_id must fail loudly (no default
        # world), and the whole batch stays unwritten on error.
        events = EventSeedSerializer.validate_section(data)
        with transaction.atomic():
            for item in events:
                Event.objects.update_or_create(
                    id=item["id"],
                    defaults={
                        "name": item["name"],
                        "world_id": item["world_id"],
                        "sort_order": item["sort_order"],
                    },
                )
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(events)} events."))
