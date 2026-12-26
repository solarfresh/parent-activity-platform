import json
import tempfile
import uuid
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from materials.models import Event, Location


class EventImportTests(TestCase):
    def test_import_seed_events(self):
        call_command("import_locations")
        call_command("import_events")
        self.assertEqual(Event.objects.count(), 7)
        self.assertEqual(
            [event.name for event in Event.objects.all()],
            ["選點心", "攪拌", "烤/冰變身", "淋醬擺盤",
             "在公園交到小熊朋友", "在公園交到小貓朋友",
             "陪累了的朋友休息"])
        # Every event belongs to the same town as the seed locations.
        world_id = Location.objects.get(name="家").world_id
        for event in Event.objects.all():
            self.assertIsInstance(event.id, uuid.UUID)
            self.assertEqual(event.world_id, world_id)

    def test_reimport_does_not_duplicate(self):
        call_command("import_events")
        call_command("import_events")
        self.assertEqual(Event.objects.count(), 7)

    def test_missing_world_id_fails_without_writing(self):
        seed = {"events": [
            {"id": str(uuid.uuid4()), "name": "選點心",
             "world_id": str(uuid.uuid4()), "sort_order": 1},
            {"id": str(uuid.uuid4()), "name": "攪拌", "sort_order": 2},
        ]}
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "events.json"
            path.write_text(json.dumps(seed), encoding="utf-8")
            with self.assertRaises(CommandError):
                call_command("import_events", path=str(path))
        self.assertEqual(Event.objects.count(), 0)

    def test_world_id_required_no_default(self):
        field = Event._meta.get_field("world_id")
        self.assertFalse(field.has_default())
        self.assertFalse(field.null)
