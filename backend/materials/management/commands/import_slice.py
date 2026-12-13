import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from materials.models import Activity, Combo, Service, Stage

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "slice.json"
REQUIRED = {
    "stages": ["code", "direction", "direction_name", "name", "description", "steps",
               "pass_evidence", "approach", "observation", "stuck_tip"],
    "activities": ["slug", "name", "category", "summary", "skills", "stage_codes",
                   "difficulty_min", "difficulty_max", "variants", "common_practice", "observation"],
    "combos": ["slug", "name", "scenario", "scenario_reason", "stage_codes",
               "difficulty_min", "difficulty_max", "steps", "pairing_tip", "observation"],
    "services": ["slug", "name", "activity_slugs", "description", "pairing"],
}


def validate(data):
    if not data.get("version"):
        raise CommandError("slice data missing required field: version")
    stage_codes = set()
    for section, fields in REQUIRED.items():
        for item in data.get(section, []):
            for field in fields:
                if item.get(field) in (None, "", []):
                    raise CommandError(f"{section} item missing required field: {field}")
        if section == "stages":
            stage_codes = {s["code"] for s in data["stages"]}
    for section in ("activities", "combos"):
        for item in data.get(section, []):
            unknown = set(item["stage_codes"]) - stage_codes
            if unknown:
                raise CommandError(f"{section} {item['slug']} references unknown stage: {sorted(unknown)}")
    activity_slugs = {a["slug"] for a in data.get("activities", [])}
    for combo in data.get("combos", []):
        for step in combo["steps"]:
            if step.get("activity_slug") not in activity_slugs:
                raise CommandError(f"combo {combo['slug']} references unknown activity: {step.get('activity_slug')}")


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
                Stage.objects.update_or_create(code=item["code"], defaults={
                    **{k: item[k] for k in REQUIRED["stages"] if k != "code"},
                    "sort_order": index, "version": version})
            stages = {s.code: s for s in Stage.objects.all()}
            for item in data["activities"]:
                activity, _ = Activity.objects.update_or_create(slug=item["slug"], defaults={
                    **{k: item[k] for k in REQUIRED["activities"] if k not in ("slug", "stage_codes")},
                    "version": version})
                activity.stages.set([stages[c] for c in item["stage_codes"]])
            for item in data["combos"]:
                combo, _ = Combo.objects.update_or_create(slug=item["slug"], defaults={
                    **{k: item[k] for k in REQUIRED["combos"] if k not in ("slug", "stage_codes")},
                    "version": version})
                combo.stages.set([stages[c] for c in item["stage_codes"]])
            for item in data["services"]:
                Service.objects.update_or_create(slug=item["slug"], defaults={
                    **{k: item[k] for k in REQUIRED["services"] if k != "slug"},
                    "version": version})
        self.stdout.write(self.style.SUCCESS(
            f"Imported slice {version}: {len(data['stages'])} stages, "
            f"{len(data['activities'])} activities, {len(data['combos'])} combos, "
            f"{len(data['services'])} services."))
