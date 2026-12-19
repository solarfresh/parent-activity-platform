import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from materials.models import Location
from materials.seed_serializers import LocationSeedSerializer

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "locations.json"


class Command(BaseCommand):
    help = (
        "Import town-map locations from locations.json (idempotent "
        "upsert by UUID id). Separate from import_situations and "
        "import_slice: locations are map structure, not situation "
        "scripts or slice materials."
    )

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        # Validate the whole batch before writing anything: a
        # missing section, a missing or empty field, a malformed
        # UUID, or a duplicate id fails loudly and writes nothing.
        locations = LocationSeedSerializer.validate_section(data)
        with transaction.atomic():
            for item in locations:
                Location.objects.update_or_create(
                    id=item["id"],
                    defaults={
                        "name": item["name"],
                        "world_id": item["world_id"],
                        "learning_goal": item["learning_goal"],
                        "sort_order": item["sort_order"],
                    },
                )
        self.stdout.write(self.style.SUCCESS(
            f"Imported {len(locations)} locations."))
