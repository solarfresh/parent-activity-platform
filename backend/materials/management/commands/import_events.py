import json
import uuid
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import Event

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "events.json"


class Command(BaseCommand):
    help = (
        "Import story events from events.json (idempotent upsert by "
        "UUID id). Separate from import_episodes and import_locations: "
        "events are world structure that script continuity unlocks, "
        "not episode scripts or map places."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        events = data.get("events", [])
        # Validate before writing anything: a missing or malformed
        # world_id must fail loudly (no default world), and the whole
        # batch stays unwritten on error.
        for item in events:
            for field in ("id", "name", "world_id"):
                if not item.get(field):
                    raise CommandError(
                        f"Event {item.get('name') or item.get('id')!r} "
                        f"is missing required field {field!r}.")
            for field in ("id", "world_id"):
                try:
                    uuid.UUID(str(item[field]))
                except ValueError:
                    raise CommandError(
                        f"Event {item['name']!r} has invalid UUID "
                        f"{field}: {item[field]!r}.")
        with transaction.atomic():
            for item in events:
                Event.objects.update_or_create(
                    id=item["id"],
                    defaults={
                        "name": item["name"],
                        "world_id": item["world_id"],
                        "sort_order": item.get("sort_order", 0),
                    },
                )
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(events)} events."))
