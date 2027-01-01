"""Bad seed data fails loudly and writes nothing (T02).

Seed validation is a DRF base serializer shared by the four import
commands: a missing section, a duplicate id, an empty required
field, or a malformed UUID is a CommandError naming section, item,
and field, and the whole batch stays unwritten.
"""

import copy
import json
import tempfile
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from materials.management.commands.import_slice import validate as validate_slice
from materials.models import LearningSituation, Event, Location, Stage, CatalogItem

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"


def load_seed(name):
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


def dialogue_seed_item(speaker):
    return {
        "id": "12345678-1234-5678-1234-567812345678",
        "key": "dialogue-test-line",
        "kind": "dialogue",
        "name": "測試台詞",
        "status": "published",
        "data": {"dialogue": {"speaker": speaker, "text": "再聽一次。"}},
    }


class SeedImportTestCase(TestCase):
    def import_data(self, command, data):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "seed.json"
            path.write_text(json.dumps(data, ensure_ascii=False),
                            encoding="utf-8")
            call_command(command, path=str(path))

    def import_data_with_media(self, command, data, media_files, labels):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "seed.json").write_text(
                json.dumps(data, ensure_ascii=False), encoding="utf-8")
            media_dir = root / "media"
            media_dir.mkdir()
            for rel, content in media_files.items():
                target = media_dir / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(content)
            (media_dir / "labels.json").write_text(
                json.dumps(labels, ensure_ascii=False), encoding="utf-8")
            call_command(command, path=str(root / "seed.json"))


class LocationSeedValidationTests(SeedImportTestCase):
    def test_missing_section_fails_without_writing(self):
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_locations", {"location": []})
        self.assertIn("locations", str(caught.exception))
        self.assertEqual(Location.objects.count(), 0)

    def test_section_not_a_list_fails(self):
        with self.assertRaises(CommandError):
            self.import_data("import_locations", {"locations": {}})
        self.assertEqual(Location.objects.count(), 0)

    def test_missing_field_fails_without_writing_batch(self):
        data = load_seed("locations.json")
        del data["locations"][1]["world_id"]
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_locations", data)
        self.assertIn("world_id", str(caught.exception))
        # The valid first item is not written either.
        self.assertEqual(Location.objects.count(), 0)

    def test_empty_name_fails(self):
        data = load_seed("locations.json")
        data["locations"][0]["name"] = ""
        with self.assertRaises(CommandError):
            self.import_data("import_locations", data)
        self.assertEqual(Location.objects.count(), 0)

    def test_malformed_world_id_fails(self):
        data = load_seed("locations.json")
        data["locations"][0]["world_id"] = "strawberry-town"
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_locations", data)
        self.assertIn("world_id", str(caught.exception))
        self.assertEqual(Location.objects.count(), 0)

    def test_duplicate_id_fails_without_writing(self):
        data = load_seed("locations.json")
        data["locations"].append(dict(data["locations"][0]))
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_locations", data)
        self.assertIn("duplicated", str(caught.exception))
        self.assertEqual(Location.objects.count(), 0)

    def test_item_not_an_object_fails(self):
        with self.assertRaises(CommandError):
            self.import_data("import_locations", {"locations": ["home"]})
        self.assertEqual(Location.objects.count(), 0)


class EventSeedValidationTests(SeedImportTestCase):
    def test_missing_section_fails_without_writing(self):
        with self.assertRaises(CommandError):
            self.import_data("import_events", {})
        self.assertEqual(Event.objects.count(), 0)

    def test_duplicate_id_fails_without_writing(self):
        data = load_seed("events.json")
        data["events"].append(dict(data["events"][0]))
        with self.assertRaises(CommandError):
            self.import_data("import_events", data)
        self.assertEqual(Event.objects.count(), 0)


class SliceSeedValidationTests(SeedImportTestCase):
    def test_missing_section_fails(self):
        data = load_seed("slice.json")
        del data["combos"]
        with self.assertRaises(CommandError) as caught:
            validate_slice(data)
        self.assertIn("combos", str(caught.exception))

    def test_duplicate_stage_id_fails(self):
        data = load_seed("slice.json")
        data["stages"].append(dict(data["stages"][0]))
        with self.assertRaises(CommandError):
            validate_slice(data)

    def test_empty_required_list_fails(self):
        data = load_seed("slice.json")
        data["activities"][0]["skills"] = []
        with self.assertRaises(CommandError) as caught:
            validate_slice(data)
        self.assertIn("skills", str(caught.exception))

    def test_zero_difficulty_passes(self):
        # Required-empty is None / "" / []; 0 is a real value.
        data = load_seed("slice.json")
        data["activities"][0]["difficulty_min"] = 0
        validate_slice(data)

    def test_bad_batch_writes_nothing(self):
        data = load_seed("slice.json")
        data["services"][0]["id"] = "not-a-uuid"
        with self.assertRaises(CommandError):
            self.import_data("import_slice", data)
        self.assertEqual(Stage.objects.count(), 0)


class LearningSituationSeedValidationTests(SeedImportTestCase):
    def setUp(self):
        call_command("import_locations")
        call_command("import_events")

    def test_missing_catalog_section_fails_without_writing(self):
        data = load_seed("situations.json")
        del data["catalog"]
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_situations", data)
        self.assertIn("catalog", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_unknown_catalog_kind_fails_without_writing(self):
        data = load_seed("situations.json")
        data["catalog"][0]["kind"] = "planet"
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_situations", data)
        self.assertIn("kind", str(caught.exception))
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_dialogue_catalog_item_imports_with_its_shape(self):
        data = load_seed("situations.json")
        speaker = next(item for item in data["catalog"]
                       if item["kind"] == "character")
        # The seed writes the speaker as the character's catalog key;
        # the stored form is the character item's id (A21).
        data["catalog"].append(dialogue_seed_item(speaker["key"]))
        self.import_data("import_situations", data)
        item = CatalogItem.objects.get(key="dialogue-test-line")
        self.assertEqual(item.kind, "dialogue")
        self.assertEqual(item.data, {"dialogue": {"speaker": speaker["id"],
                                                  "text": "再聽一次。"}})

    def test_dialogue_item_with_matching_audio_label_imports(self):
        data = load_seed("situations.json")
        speaker = next(item for item in data["catalog"]
                       if item["kind"] == "character")
        data["catalog"].append(dialogue_seed_item(speaker["key"]))
        self.import_data_with_media(
            "import_situations", data,
            {"dialogue-test-line/audio.mp3": b"fake audio"},
            {"dialogue-test-line/audio": "再聽一次。"})
        item = CatalogItem.objects.get(key="dialogue-test-line")
        media = item.media_files.get(name="audio")
        self.assertEqual(media.label, "再聽一次。")

    def test_dialogue_audio_label_mismatch_fails_without_writing(self):
        data = load_seed("situations.json")
        speaker = next(item for item in data["catalog"]
                       if item["kind"] == "character")
        data["catalog"].append(dialogue_seed_item(speaker["key"]))
        with self.assertRaises(CommandError):
            self.import_data_with_media(
                "import_situations", data,
                {"dialogue-test-line/audio.mp3": b"fake audio"},
                {"dialogue-test-line/audio": "聽一次。"})
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_duplicate_catalog_id_rolls_back_batch(self):
        data = load_seed("situations.json")
        data["catalog"].append(dict(data["catalog"][0]))
        with self.assertRaises(CommandError):
            self.import_data("import_situations", data)
        # Items written before the duplicate roll back with it.
        self.assertEqual(CatalogItem.objects.count(), 0)
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_duplicate_situation_id_rolls_back_batch(self):
        data = load_seed("situations.json")
        data["situations"].append(copy.deepcopy(data["situations"][0]))
        with self.assertRaises(CommandError):
            self.import_data("import_situations", data)
        self.assertEqual(LearningSituation.objects.count(), 0)
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_malformed_situation_id_fails_as_command_error(self):
        data = load_seed("situations.json")
        data["situations"][0]["id"] = "situation-one"
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_situations", data)
        self.assertIn("id", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_missing_location_fails_as_command_error(self):
        data = load_seed("situations.json")
        del data["situations"][0]["location"]
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_situations", data)
        self.assertIn("location", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_unknown_status_fails(self):
        data = load_seed("situations.json")
        data["situations"][0]["status"] = "archived"
        with self.assertRaises(CommandError):
            self.import_data("import_situations", data)
        self.assertEqual(LearningSituation.objects.count(), 0)


class PublishedLearningGoalTests(SeedImportTestCase):
    def setUp(self):
        call_command("import_locations")
        call_command("import_events")

    def test_published_without_learning_goal_fails_without_writing(self):
        data = load_seed("situations.json")
        data["situations"][0]["learningGoal"] = ""
        with self.assertRaises(CommandError) as caught:
            self.import_data("import_situations", data)
        self.assertIn("learningGoal", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_draft_without_learning_goal_imports(self):
        data = load_seed("situations.json")
        data["situations"][0]["status"] = "draft"
        data["situations"][0]["learningGoal"] = ""
        self.import_data("import_situations", data)
        situation = LearningSituation.objects.get(name="想做點心給媽媽")
        self.assertEqual(situation.learning_goal, "")


class CatalogKeySeedTests(SeedImportTestCase):
    """Catalog keys: required, unique in the batch, and served by
    the catalog API (the frontend binds pictures by key)."""

    def test_seed_catalog_all_keyed_and_unique(self):
        data = load_seed("situations.json")
        keys = [item["key"] for item in data["catalog"]]
        self.assertEqual(len(keys), len(set(keys)))
        self.assertTrue(all(keys))

    def test_missing_key_fails_without_writing(self):
        data = load_seed("situations.json")
        del data["catalog"][0]["key"]
        with self.assertRaises(CommandError):
            self.import_data("import_situations", data)
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_duplicate_key_fails_without_writing(self):
        data = load_seed("situations.json")
        data["catalog"][1]["key"] = data["catalog"][0]["key"]
        with self.assertRaises(CommandError):
            self.import_data("import_situations", data)
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_catalog_serves_keys(self):
        self.import_data("import_locations", load_seed("locations.json"))
        self.import_data("import_events", load_seed("events.json"))
        self.import_data("import_situations", load_seed("situations.json"))
        item = CatalogItem.objects.get(key="character-mimi")
        self.assertEqual(item.name, "小貓")
