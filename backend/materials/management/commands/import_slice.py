import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import Activity, Combo, Service, Stage
from materials.seed_serializers import (
    ActivitySeedSerializer,
    ComboSeedSerializer,
    ServiceSeedSerializer,
    StageSeedSerializer,
)

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "slice.json"
SECTIONS = {
    "stages": StageSeedSerializer,
    "activities": ActivitySeedSerializer,
    "combos": ComboSeedSerializer,
    "services": ServiceSeedSerializer,
}


def validate(data):
    """Validate slice seed data; return (version, validated sections).

    Field shape, required fields, UUIDs, and duplicate ids are the
    seed serializers' job; the in-file reference checks below are
    this command's domain rule and stay here.
    """
    if not isinstance(data, dict) or not data.get("version"):
        raise CommandError("slice data missing required field: version")
    sections = {name: serializer.validate_section(data)
                for name, serializer in SECTIONS.items()}
    stage_ids = {item["id"] for item in sections["stages"]}
    for section in ("activities", "combos"):
        for item in sections[section]:
            unknown = set(item["stage_ids"]) - stage_ids
            if unknown:
                raise CommandError(
                    f"{section} {item['id']} references unknown stage: "
                    f"{sorted(str(u) for u in unknown)}")
    activity_ids = {item["id"] for item in sections["activities"]}
    for combo in sections["combos"]:
        for step in combo["steps"]:
            if str(step.get("activity_id")) not in {str(a) for a in activity_ids}:
                raise CommandError(
                    f"combo {combo['id']} references unknown activity: "
                    f"{step.get('activity_id')}")
    for service in sections["services"]:
        unknown = set(service["activity_ids"]) - activity_ids
        if unknown:
            raise CommandError(
                f"service {service['id']} references unknown activity: "
                f"{sorted(str(u) for u in unknown)}")
    return data["version"], sections


class Command(BaseCommand):
    help = "Import de-privatized slice materials from slice.json (idempotent upsert)."

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(DEFAULT_PATH))

    def handle(self, *args, **options):
        data = json.loads(Path(options["path"]).read_text(encoding="utf-8"))
        version, sections = validate(data)
        with transaction.atomic():
            for index, item in enumerate(sections["stages"]):
                Stage.objects.update_or_create(id=item["id"], defaults={
                    **{k: v for k, v in item.items() if k != "id"},
                    "sort_order": index, "version": version})
            stages = {s.id: s for s in Stage.objects.all()}
            for item in sections["activities"]:
                activity, _ = Activity.objects.update_or_create(
                    id=item["id"], defaults={
                        **{k: v for k, v in item.items()
                           if k not in ("id", "stage_ids")},
                        "version": version})
                activity.stages.set([stages[c] for c in item["stage_ids"]])
            for item in sections["combos"]:
                combo, _ = Combo.objects.update_or_create(
                    id=item["id"], defaults={
                        **{k: v for k, v in item.items()
                           if k not in ("id", "stage_ids")},
                        "version": version})
                combo.stages.set([stages[c] for c in item["stage_ids"]])
            for item in sections["services"]:
                Service.objects.update_or_create(id=item["id"], defaults={
                    **{k: v for k, v in item.items()
                       if k not in ("id", "activity_ids")},
                    # Stored as JSON strings, as in the seed file.
                    "activity_ids": [str(a) for a in item["activity_ids"]],
                    "version": version})
        self.stdout.write(self.style.SUCCESS(
            f"Imported slice {version}: {len(sections['stages'])} stages, "
            f"{len(sections['activities'])} activities, "
            f"{len(sections['combos'])} combos, "
            f"{len(sections['services'])} services."))
