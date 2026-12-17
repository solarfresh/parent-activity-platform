import json
import uuid
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import Activity, Combo, Service, Stage

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "slice.json"
REQUIRED = {
    "stages": ["id", "direction", "direction_name", "name", "description", "steps",
               "pass_evidence", "approach", "observation", "stuck_tip"],
    "activities": ["id", "name", "category", "summary", "skills", "stage_ids",
                   "difficulty_min", "difficulty_max", "variants", "common_practice", "observation"],
    "combos": ["id", "name", "scenario", "scenario_reason", "stage_ids",
               "difficulty_min", "difficulty_max", "steps", "pairing_tip", "observation"],
    "services": ["id", "name", "activity_ids", "description", "pairing"],
}


def validate(data):
    if not data.get("version"):
        raise CommandError("slice data missing required field: version")
    stage_ids = set()
    for section, fields in REQUIRED.items():
        for item in data.get(section, []):
            for field in fields:
                if item.get(field) in (None, "", []):
                    raise CommandError(f"{section} item missing required field: {field}")
            # Ids are UUIDs; a readable or malformed id is a seed error,
            # reported by name instead of failing inside the ORM.
            try:
                uuid.UUID(item["id"])
            except (ValueError, AttributeError, TypeError):
                raise CommandError(f"{section} item id is not a UUID: {item['id']!r}")
        if section == "stages":
            stage_ids = {s["id"] for s in data["stages"]}
    for section in ("activities", "combos"):
        for item in data.get(section, []):
            unknown = set(item["stage_ids"]) - stage_ids
            if unknown:
                raise CommandError(f"{section} {item['id']} references unknown stage: {sorted(unknown)}")
    activity_ids = {a["id"] for a in data.get("activities", [])}
    for combo in data.get("combos", []):
        for step in combo["steps"]:
            if step.get("activity_id") not in activity_ids:
                raise CommandError(f"combo {combo['id']} references unknown activity: {step.get('activity_id')}")
    for service in data.get("services", []):
        unknown = set(service["activity_ids"]) - activity_ids
        if unknown:
            raise CommandError(f"service {service['id']} references unknown activity: {sorted(unknown)}")


class Command(BaseCommand):
    help = "Import de-privatized slice materials from slice.json (idempotent upsert)."

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        validate(data)
        version = data["version"]
        with transaction.atomic():
            for index, item in enumerate(data["stages"]):
                Stage.objects.update_or_create(id=item["id"], defaults={
                    **{k: item[k] for k in REQUIRED["stages"] if k != "id"},
                    "sort_order": index, "version": version})
            stages = {str(s.id): s for s in Stage.objects.all()}
            for item in data["activities"]:
                activity, _ = Activity.objects.update_or_create(id=item["id"], defaults={
                    **{k: item[k] for k in REQUIRED["activities"] if k not in ("id", "stage_ids")},
                    "version": version})
                activity.stages.set([stages[c] for c in item["stage_ids"]])
            for item in data["combos"]:
                combo, _ = Combo.objects.update_or_create(id=item["id"], defaults={
                    **{k: item[k] for k in REQUIRED["combos"] if k not in ("id", "stage_ids")},
                    "version": version})
                combo.stages.set([stages[c] for c in item["stage_ids"]])
            for item in data["services"]:
                Service.objects.update_or_create(id=item["id"], defaults={
                    **{k: item[k] for k in REQUIRED["services"] if k != "id"},
                    "version": version})
        self.stdout.write(self.style.SUCCESS(
            f"Imported slice {version}: {len(data['stages'])} stages, "
            f"{len(data['activities'])} activities, {len(data['combos'])} combos, "
            f"{len(data['services'])} services."))
