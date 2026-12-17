import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from materials.models import Location

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "locations.json"


class Command(BaseCommand):
    help = (
        "Import town-map locations from locations.json (idempotent "
        "upsert by slug). Separate from import_episodes and "
        "import_slice: locations are map structure, not episode "
        "scripts or slice materials."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        locations = data.get("locations", [])
        with transaction.atomic():
            for item in locations:
                Location.objects.update_or_create(
                    slug=item["slug"],
                    defaults={
                        "name": item["name"],
                        "world_id": item["world_id"],
                        "learning_goal": item["learning_goal"],
                        "sort_order": item.get("sort_order", 0),
                    },
                )
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(locations)} locations."))
