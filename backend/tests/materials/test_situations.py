import copy
import json
import re
import tempfile
import uuid
from pathlib import Path

from django.core.management import call_command
from django.db.models import ProtectedError
from django.core.management.base import CommandError
from django.test import TestCase

from iam.auth import create_api_key
from materials.serializers import LearningSituationWriteSerializer
from materials.models import LearningSituation, LearningSituationCatalogReference, Event, Location, CatalogItem
from materials.script_validation import ScriptValidationError, extract_references

SEED_PATH = Path(__file__).resolve().parents[2] / "materials" / "data" / "situations.json"


def home_id():
    return str(Location.objects.get(name="家").id)


def seed_document():
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    return data["situations"][0]["script"]

def write_situation(situation_id, name, learning_goal, title, status,
                    format_version, document, location_id, **card):
    """Write one situation through the shared write serializer.

    Raises ScriptValidationError carrying the serializer errors, so
    rejection tests assert on the same messages the seed import
    reports.
    """
    existing = LearningSituation.objects.filter(id=situation_id).first()
    serializer = LearningSituationWriteSerializer(
        instance=existing,
        data={"name": name, "learningGoal": learning_goal,
              "title": title, "status": status,
              "formatVersion": format_version, "script": document,
              "location": location_id, **card})
    if not serializer.is_valid():
        raise ScriptValidationError(str(serializer.errors))
    return serializer.save(id=situation_id)


class LearningSituationImportTests(TestCase):
    def test_import_success_and_reference_index(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        situation = LearningSituation.objects.get(title="小兔子做點心給媽媽")
        self.assertEqual(situation.status, LearningSituation.Status.PUBLISHED)
        self.assertEqual(situation.revision, 1)
        self.assertEqual(situation.format_version, "1")
        self.assertEqual(situation.location.name, "家")
        indexed = {(ref.catalog_item.kind, str(ref.catalog_item.id))
                   for ref in situation.catalog_references.select_related("catalog_item")}
        self.assertEqual(indexed, extract_references(situation.script))
        # Spot-check each reference kind the seed script actually uses,
        # by display name (ids are UUIDs).
        indexed_names = {(ref.catalog_item.kind, ref.catalog_item.name)
                         for ref in situation.catalog_references.select_related("catalog_item")}
        for key in [("prop", "烤箱"), ("prop", "蛋塔"), ("character", "兔媽媽"),
                    ("background", "花園"), ("stageMode", "魔法"),
                    ("stageMode", "涼爽"), ("effect", "口號"),
                    ("action", "攪拌"), ("word", "塔"), ("word", "奶"),
                    ("word", "擺"), ("word", "紅")]:
            self.assertIn(key, indexed_names)

    def test_park_situation_imported_at_park_with_six_scenes(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        situation = LearningSituation.objects.get(title="先看一看，再問一問")
        self.assertEqual(situation.location.name, "公園")
        self.assertEqual(situation.status, LearningSituation.Status.PUBLISHED)
        scenes = situation.script["scenes"]
        self.assertEqual(len(scenes), 6)
        segments = [s for scene in scenes for s in scene["segments"]]
        choices = [s for s in segments if s["type"] == "choice"
                   and s["recordAs"] in ("watchReaction", "joinReaction",
                                         "catReaction", "restReaction")]
        self.assertEqual([len(s["options"]) for s in choices], [3, 3, 3, 3])
        text = "".join(s.get("text", "") + s.get("prompt", "") for s in segments)
        self.assertGreaterEqual(text.count("先看一看，再問一問"), 6)
        self.assertIn("朋友累了，陪他休息", text)
        indexed_names = {(ref.catalog_item.kind, ref.catalog_item.name)
                         for ref in situation.catalog_references.select_related("catalog_item")}
        for key in [("character", "小熊"), ("character", "小貓"),
                    ("background", "公園"), ("prop", "球"),
                    ("action", "拍手"), ("action", "坐下")]:
            self.assertIn(key, indexed_names)

    def test_reimport_unchanged_keeps_revision(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        situation = LearningSituation.objects.get(title="小兔子做點心給媽媽")
        self.assertEqual(situation.revision, 1)
        self.assertEqual(LearningSituationCatalogReference.objects.filter(situation=situation).count(),
                         len(extract_references(situation.script)))

    def test_seed_script_restores_prototype_completeness(self):
        document = seed_document()
        segments = [segment for scene in document["scenes"]
                    for segment in scene["segments"]]
        by_id = {segment["id"]: segment for segment in segments}
        # Opening outfit choice is recorded as appearance (D11); the
        # opening line follows before the warm-up practice.
        self.assertEqual(document["start"], "s01-outfit")
        self.assertEqual(by_id["s01-outfit"]["recordAs"], "appearance")
        self.assertEqual(
            [option["id"] for option in by_id["s01-outfit"]["options"]],
            ["apron", "dress", "overalls"])
        self.assertIn("送給媽媽", by_id["s02-opening"]["text"])
        # Nine practice rounds, choice-dependent words resolved from
        # records rather than hardcoded per branch.
        practices = [s for s in segments if s["type"] == "practice"]
        self.assertEqual(len(practices), 9)
        seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        word_ids = {item["name"]: item["id"] for item in seed["catalog"]
                    if item["kind"] == "word"}
        self.assertEqual(
            by_id["s07-want-word"]["word"],
            {"fromRecord": "want",
             "map": {"egg-tart": word_ids["塔"], "milk-custard": word_ids["奶"]}})
        self.assertEqual(
            by_id["s20-product-word"]["word"]["fromRecord"], "product")
        self.assertEqual(by_id["s32-challenge-product"]["mode"], "challenge")
        self.assertEqual(by_id["s33-challenge-ma"]["word"], {"wordId": word_ids["媽"]})
        self.assertEqual(set(document["words"]), set(word_ids.values()))
        # Drinks are barley / black tea again, and recap lines fill
        # placeholders from the choice and derivation records.
        self.assertEqual(
            [option["id"] for option in by_id["s28-drink"]["options"]],
            ["barley", "black-tea"])
        # R4b: dedicated pictures replace the borrowed ones, choice
        # cards carry large zhuyin, and the finished snack is one
        # prop whose kind/sauce parameters follow the records.
        prop_ids = {item["name"]: item["id"] for item in seed["catalog"]
                    if item["kind"] == "prop"}
        self.assertEqual(
            [o["pictureId"] for o in by_id["s01-outfit"]["options"]],
            [prop_ids["圍裙"], prop_ids["粉紅洋裝"], prop_ids["吊帶褲"]])
        self.assertEqual(
            [o["pictureId"] for o in by_id["s28-drink"]["options"]],
            [prop_ids["麥茶"], prop_ids["紅茶"]])
        self.assertEqual(by_id["s06-want"]["options"][0]["zhuyin"], "ㄊㄚˇ")
        self.assertEqual(by_id["s09-stir"]["prop"], {"id": prop_ids["攪拌碗"]})
        self.assertEqual(by_id["s14-guess"]["prop"], {"id": prop_ids["蓋子"]})
        self.assertEqual(
            by_id["s24-sauce-strawberry"]["prop"]["params"]["sauce"],
            {"fromRecord": "sauce"})
        self.assertEqual(by_id["s27-plate-done"]["prop"]["id"],
                         prop_ids["擺好的點心"])
        for placeholder in ("{want}", "{method}", "{product}"):
            self.assertIn(placeholder, by_id["s18-explain-transform"]["text"])
        self.assertIn("{method}", by_id["s36-mother"]["text"])
        self.assertIn("{sauce}", by_id["s38-ending"]["text"])
        self.assertIn("{drink}", by_id["s38-ending"]["text"])

    def test_seed_scenes_reference_known_events(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        names = {str(event.id): event.name for event in Event.objects.all()}
        tagged = {}
        for situation in LearningSituation.objects.all():
            for scene in situation.script["scenes"]:
                for event_id in scene.get("eventIds", []):
                    tagged.setdefault(situation.title, {})[scene["id"]] = names[event_id]
        self.assertEqual(tagged["小兔子做點心給媽媽"], {
            "choosing-snack": "選點心", "stirring": "攪拌",
            "choosing-method": "烤/冰變身", "baking": "烤/冰變身",
            "chilling": "烤/冰變身", "guessing": "烤/冰變身",
            "reveal": "烤/冰變身", "sauce": "淋醬擺盤", "plating": "淋醬擺盤"})
        self.assertEqual(tagged["先看一看，再問一問"], {
            "beside-ball": "在公園交到小熊朋友",
            "want-to-join": "在公園交到小熊朋友",
            "cat-joins": "在公園交到小貓朋友",
            "signal-changes": "陪累了的朋友休息"})

    def test_unknown_event_id_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        unknown = str(uuid.uuid4())
        document["scenes"][1]["eventIds"] = [unknown]
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1", document, home_id())
        self.assertIn(unknown, str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_missing_event_ids_treated_as_no_events(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        for scene in document["scenes"]:
            scene.pop("eventIds", None)
        situation = write_situation(str(uuid.uuid4()), "無事件情境", "測試目標", "無事件情境", "published", "1",
                                 document, home_id())
        self.assertTrue(all("eventIds" not in scene
                            for scene in situation.script["scenes"]))

    def test_seed_options_unlock_only_enacting_choices(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        names = {str(event.id): event.name for event in Event.objects.all()}
        unlocks = {}
        for situation in LearningSituation.objects.all():
            for scene in situation.script["scenes"]:
                for segment in scene["segments"]:
                    for option in segment.get("options") or []:
                        for event_id in option.get("unlockEventIds", []):
                            unlocks.setdefault(situation.title, {})[
                                (segment["id"], option["id"])] = names[event_id]
        self.assertEqual(unlocks["小兔子做點心給媽媽"], {
            ("s06-want", "egg-tart"): "選點心",
            ("s06-want", "milk-custard"): "選點心",
            ("s11-method", "bake"): "烤/冰變身",
            ("s11-method", "chill"): "烤/冰變身",
            ("s22-sauce", "strawberry"): "淋醬擺盤",
            ("s22-sauce", "caramel"): "淋醬擺盤"})
        self.assertEqual(unlocks["先看一看，再問一問"], {
            ("p09-choice-watch", "wave"): "在公園交到小熊朋友",
            ("p21-choice-join", "ask"): "在公園交到小熊朋友",
            ("p45-choice-cat", "greet"): "在公園交到小貓朋友",
            ("p58-choice-rest", "sit"): "陪累了的朋友休息"})

    def test_unknown_unlock_event_id_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        unknown = str(uuid.uuid4())
        for scene in document["scenes"]:
            for segment in scene["segments"]:
                for option in segment.get("options") or []:
                    if "unlockEventIds" in option:
                        option["unlockEventIds"] = [unknown]
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1", document, home_id())
        self.assertIn(unknown, str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_missing_unlock_event_ids_treated_as_unlocks_nothing(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        for scene in document["scenes"]:
            for segment in scene["segments"]:
                for option in segment.get("options") or []:
                    option.pop("unlockEventIds", None)
        situation = write_situation(str(uuid.uuid4()), "無解鎖情境", "測試目標", "無解鎖情境", "published", "1",
                                 document, home_id())
        self.assertTrue(all(
            "unlockEventIds" not in option
            for scene in situation.script["scenes"]
            for segment in scene["segments"]
            for option in segment.get("options") or []))

    def test_unknown_catalog_id_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][0]["options"][0]["pictureId"] = "no-such-prop"
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1", document, home_id())
        self.assertIn("no-such-prop", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_invalid_jump_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][1]["next"] = "s99"
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1", document, home_id())
        self.assertIn("s99", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_unknown_start_rejected(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        document = copy.deepcopy(seed_document())
        document["start"] = "nowhere"
        with self.assertRaises(ScriptValidationError):
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1", document, home_id())
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_unsupported_format_version_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "99", seed_document(), home_id())
        self.assertIn("99", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_seed_script_document_uses_camelcase_keys_only(self):
        # T04c: one naming set across the API and the script
        # document. Every key in the seed envelope, catalog and
        # script documents is camelCase (record keys and option ids
        # are values, not keys, and may stay readable kebab-case).
        data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        snake_keys = []

        def walk(node):
            if isinstance(node, dict):
                for key, value in node.items():
                    if re.fullmatch(r"[a-z]+(_[a-z]+)+", key):
                        snake_keys.append(key)
                    walk(value)
            elif isinstance(node, list):
                for value in node:
                    walk(value)

        walk(data)
        self.assertEqual(snake_keys, [])
        for item in data["situations"]:
            self.assertEqual(item["formatVersion"], "1")
        kinds = {item["kind"] for item in data["catalog"]}
        self.assertIn("stageMode", kinds)
        self.assertNotIn("stage_mode", kinds)

    def test_old_snake_case_format_version_key_rejected_not_written(self):
        # Direct rename, no compatibility (T04c option A): a document
        # still carrying format_version fails naming formatVersion.
        call_command("import_locations")
        call_command("import_events")
        data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        for item in data["situations"]:
            item["format_version"] = item.pop("formatVersion")
        with tempfile.NamedTemporaryFile(
                "w", suffix=".json", encoding="utf-8", delete=False) as handle:
            json.dump(data, handle, ensure_ascii=False)
            path = handle.name
        with self.assertRaises(CommandError) as caught:
            call_command("import_situations", path=path)
        self.assertIn("formatVersion", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_unknown_location_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1",
                           seed_document(), str(uuid.uuid4()))
        self.assertIn("'location'", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_missing_location_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        with self.assertRaises(ScriptValidationError) as caught:
            write_situation(str(uuid.uuid4()), "壞情境", "測試目標", "壞情境", "published", "1",
                           seed_document(), None)
        self.assertIn("'location'", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 3)

    def test_location_field_required_without_default(self):
        field = LearningSituation._meta.get_field("location")
        self.assertFalse(field.null)
        self.assertFalse(field.has_default())


class LearningSituationApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")
        cls.raw_key = create_api_key("test-family")

    def get(self, url, key=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {key}"} if key is not None else {}
        return self.client.get(url, **headers)

    def test_situation_list_public_without_key(self):
        data = self.get("/api/v1/situations").json()
        self.assertEqual(data["count"], 3)
        for item in data["results"]:
            uuid.UUID(item["id"])  # id is a UUID, not a slug
            self.assertEqual(item["formatVersion"], "1")
        self.assertEqual({item["title"] for item in data["results"]},
                         {"小兔子做點心給媽媽", "先看一看，再問一問",
                          "大樹下聽音找卡"})
        self.assertEqual(
            {(item["name"], item["learningGoal"]) for item in data["results"]},
            {("想做點心給媽媽", "注音二拼"), ("想加入朋友一起玩", "社會參照"),
             ("大樹下聽音找卡", "認識注音")})

    def test_old_episodes_path_gone(self):
        self.assertEqual(self.get("/api/v1/episodes").status_code, 404)

    def test_situation_script_public_shape_matches_seed_document(self):
        situation_id = next(item["id"] for item in
                          self.get("/api/v1/situations").json()["results"]
                          if item["title"] == "小兔子做點心給媽媽")
        response = self.get(f"/api/v1/situations/{situation_id}")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        # US-088 T04 adds a top-level manifest next to the document;
        # the document itself must still equal the seed document, and
        # the manifest must list exactly the situation's recorded
        # catalog references with their current versions.
        manifest = body.pop("manifest")
        self.assertEqual(body, seed_document())
        references = (LearningSituationCatalogReference.objects
                      .filter(situation_id=situation_id)
                      .select_related("catalog_item"))
        expected = sorted(
            ({"key": ref.catalog_item.key,
              "version": ref.catalog_item.version}
             for ref in references),
            key=lambda entry: entry["key"])
        self.assertEqual(manifest, {"catalog": expected})

    def test_unpublished_situation_not_exposed(self):
        draft_id, review_id = str(uuid.uuid4()), str(uuid.uuid4())
        write_situation(draft_id, "草稿情境", "", "草稿情境", "draft", "1", seed_document(), home_id())
        write_situation(review_id, "待審情境", "", "待審情境", "inReview", "1", seed_document(), home_id())
        ids = {item["id"] for item in self.get("/api/v1/situations").json()["results"]}
        self.assertNotIn(draft_id, ids)
        self.assertNotIn(review_id, ids)
        self.assertEqual(self.get(f"/api/v1/situations/{draft_id}").status_code, 404)
        self.assertEqual(self.get(f"/api/v1/situations/{review_id}").status_code, 404)

    def test_catalog_kind_filter(self):
        data = self.get("/api/v1/catalog?kind=prop", self.raw_key).json()
        names = {item["name"] for item in data["results"]}
        self.assertIn("蛋塔", names)
        self.assertIn("烤箱", names)
        for item in data["results"]:
            uuid.UUID(item["id"])
        self.assertTrue(all(item["kind"] == "prop" for item in data["results"]))
        words = self.get("/api/v1/catalog?kind=word", self.raw_key).json()
        self.assertEqual(
            {item["name"] for item in words["results"]},
            {"媽", "塔", "糖", "奶", "烤", "冰", "莓", "擺", "麥", "紅"})

    def test_catalog_unknown_kind_400(self):
        response = self.get("/api/v1/catalog?kind=nope", self.raw_key)
        self.assertEqual(response.status_code, 400)

    def test_catalog_is_public(self):
        # US-078 D06 supersedes the earlier key gate: the catalog
        # serves published catalog only and is public, with or
        # without a (wrong) family key.
        self.assertEqual(self.get("/api/v1/catalog").status_code, 200)
        self.assertEqual(self.get("/api/v1/catalog", "pap_wrong").status_code, 200)

    def test_unknown_situation_404(self):
        self.assertEqual(self.get("/api/v1/situations/nope").status_code, 404)
        self.assertEqual(
            self.get(f"/api/v1/situations/{uuid.uuid4()}").status_code, 404)


class InvitationCardFieldTests(TestCase):
    """US-068 T01: sender / representative prop / invitation text."""

    def setUp(self):
        self.location = Location.objects.create(
            name="學校", world_id=uuid.uuid4())
        self.sender = CatalogItem.objects.create(
            kind=CatalogItem.Kind.CHARACTER, key="character-test-cat",
            name="小貓同學")
        self.prop = CatalogItem.objects.create(
            kind=CatalogItem.Kind.PROP, key="prop-test-card-box",
            name="卡盒")

    def make_situation(self, **kwargs):
        return LearningSituation.objects.create(
            name="想找聲音卡片", title="校門聽音找卡",
            location=self.location, format_version="1", **kwargs)

    def test_invitation_card_fields_default_empty(self):
        situation = self.make_situation()
        self.assertIsNone(situation.sender)
        self.assertIsNone(situation.representative_prop)
        self.assertEqual(situation.invitation_text, "")

    def test_invitation_card_references_readable_both_ways(self):
        situation = self.make_situation(
            sender=self.sender, representative_prop=self.prop,
            invitation_text="我的卡片被風吹散了，來校門口幫我找一找，好嗎？")
        situation.refresh_from_db()
        self.assertEqual(situation.sender.name, "小貓同學")
        self.assertEqual(situation.representative_prop.name, "卡盒")
        self.assertIn("吹散", situation.invitation_text)
        self.assertEqual(
            list(self.sender.sent_situations.all()), [situation])
        self.assertEqual(
            list(self.prop.represented_situations.all()), [situation])

    def test_referenced_catalog_cannot_be_deleted(self):
        self.make_situation(sender=self.sender,
                            representative_prop=self.prop)
        with self.assertRaises(ProtectedError):
            self.sender.delete()
        with self.assertRaises(ProtectedError):
            self.prop.delete()


class InvitationCardSeedTests(TestCase):
    """US-068 T02: card fields through seed import and PATCH."""

    def import_seed(self, mutate=None):
        call_command("import_locations")
        call_command("import_events")
        if mutate is None:
            call_command("import_situations")
            return
        data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        mutate(data)
        with tempfile.NamedTemporaryFile(
                "w", suffix=".json", delete=False,
                encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False)
            path = handle.name
        call_command("import_situations", path=path)

    def catalog_id(self, data, kind, name):
        return next(item["id"] for item in data["catalog"]
                    if item["kind"] == kind and item["name"] == name)

    def test_seed_without_card_fields_imports_empty(self):
        self.import_seed()
        for situation in LearningSituation.objects.exclude(
                title="大樹下聽音找卡"):
            self.assertIsNone(situation.sender)
            self.assertIsNone(situation.representative_prop)
            self.assertEqual(situation.invitation_text, "")

    def test_seed_card_fields_import_and_bump_revision_on_change(self):
        def add_card(data):
            situation = data["situations"][0]
            situation["sender"] = self.catalog_id(
                data, "character", "兔媽媽")
            situation["representativeProp"] = self.catalog_id(
                data, "prop", "蛋塔")
            situation["invitationText"] = "來幫我做點心，好嗎？"
        self.import_seed(add_card)
        situation = LearningSituation.objects.get(title="小兔子做點心給媽媽")
        self.assertEqual(situation.sender.name, "兔媽媽")
        self.assertEqual(situation.representative_prop.name, "蛋塔")
        self.assertEqual(situation.invitation_text, "來幫我做點心，好嗎？")
        self.assertEqual(situation.revision, 1)
        # Reimport unchanged keeps revision; changing only the
        # invitation sentence bumps it.
        self.import_seed(add_card)
        situation.refresh_from_db()
        self.assertEqual(situation.revision, 1)

        def change_text(data):
            add_card(data)
            data["situations"][0]["invitationText"] = "點心時間到了，來幫忙吧！"
        self.import_seed(change_text)
        situation.refresh_from_db()
        self.assertEqual(situation.revision, 2)
        self.assertEqual(situation.invitation_text, "點心時間到了，來幫忙吧！")

    def test_seed_unknown_sender_rejected_not_written(self):
        def bad_sender(data):
            data["situations"][0]["sender"] = str(uuid.uuid4())
        with self.assertRaises(CommandError) as caught:
            self.import_seed(bad_sender)
        self.assertIn("'sender'", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_seed_wrong_kind_sender_rejected_not_written(self):
        def prop_sender(data):
            data["situations"][0]["sender"] = self.catalog_id(
                data, "prop", "蛋塔")
        with self.assertRaises(CommandError) as caught:
            self.import_seed(prop_sender)
        self.assertIn("'sender'", str(caught.exception))
        self.assertEqual(LearningSituation.objects.count(), 0)

    def test_patch_invitation_text_only(self):
        self.import_seed()
        situation = LearningSituation.objects.get(title="小兔子做點心給媽媽")
        serializer = LearningSituationWriteSerializer(
            instance=situation,
            data={"invitationText": "來幫我做點心，好嗎？"},
            partial=True)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        situation.refresh_from_db()
        self.assertEqual(situation.invitation_text, "來幫我做點心，好嗎？")
        self.assertEqual(situation.title, "小兔子做點心給媽媽")
        self.assertEqual(situation.revision, 2)


class InvitationCardApiTests(TestCase):
    """US-068 T03: card fields in the situation summary API."""

    def setUp(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")

    def test_summary_returns_null_card_fields_without_card(self):
        data = self.client.get("/api/v1/situations").json()
        self.assertEqual(len(data["results"]), 3)
        cardless = [
            item for item in data["results"]
            if item["title"] != "大樹下聽音找卡"
        ]
        self.assertEqual(len(cardless), 2)
        for item in cardless:
            self.assertIsNone(item["senderId"])
            self.assertIsNone(item["representativePropId"])
            self.assertEqual(item["invitationText"], "")

    def test_summary_returns_card_fields(self):
        situation = LearningSituation.objects.get(title="小兔子做點心給媽媽")
        sender = CatalogItem.objects.get(
            kind=CatalogItem.Kind.CHARACTER, name="兔媽媽")
        prop = CatalogItem.objects.get(
            kind=CatalogItem.Kind.PROP, name="蛋塔")
        situation.sender = sender
        situation.representative_prop = prop
        situation.invitation_text = "來幫我做點心，好嗎？"
        situation.save()
        data = self.client.get(
            f"/api/v1/locations/{situation.location_id}/situations").json()
        item = next(row for row in data["results"]
                    if row["id"] == str(situation.id))
        self.assertEqual(item["senderId"], str(sender.id))
        self.assertEqual(item["representativePropId"], str(prop.id))
        self.assertEqual(item["invitationText"], "來幫我做點心，好嗎？")


class InvitationCardSeedToApiTests(TestCase):
    """US-068 T04: card fields from seed import through the API.

    T02 covers seed import into the database and T03 covers the
    summary API from database rows; this class guards the seam
    US-066 depends on: what the seed file declares is what the
    situation list returns.
    """

    def import_seed(self, mutate=None):
        call_command("import_locations")
        call_command("import_events")
        if mutate is None:
            call_command("import_situations")
            return
        data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
        mutate(data)
        with tempfile.NamedTemporaryFile(
                "w", suffix=".json", delete=False,
                encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False)
            path = handle.name
        call_command("import_situations", path=path)

    def test_seed_card_fields_reach_summary_api(self):
        declared = {}

        def add_card(data):
            situation = data["situations"][0]
            declared["sender"] = next(
                item["id"] for item in data["catalog"]
                if item["kind"] == "character" and item["name"] == "兔媽媽")
            declared["representativeProp"] = next(
                item["id"] for item in data["catalog"]
                if item["kind"] == "prop" and item["name"] == "蛋塔")
            situation["sender"] = declared["sender"]
            situation["representativeProp"] = declared["representativeProp"]
            situation["invitationText"] = "來幫我做點心，好嗎？"
        self.import_seed(add_card)
        data = self.client.get("/api/v1/situations").json()
        item = next(row for row in data["results"]
                    if row["title"] == "小兔子做點心給媽媽")
        self.assertEqual(item["senderId"], declared["sender"])
        self.assertEqual(
            item["representativePropId"], declared["representativeProp"])
        self.assertEqual(item["invitationText"], "來幫我做點心，好嗎？")

    def test_seed_without_card_fields_reaches_summary_api_as_null(self):
        self.import_seed()
        data = self.client.get("/api/v1/situations").json()
        self.assertEqual(len(data["results"]), 3)
        cardless = [
            item for item in data["results"]
            if item["title"] != "大樹下聽音找卡"
        ]
        self.assertEqual(len(cardless), 2)
        for item in cardless:
            self.assertIsNone(item["senderId"])
            self.assertIsNone(item["representativePropId"])
            self.assertEqual(item["invitationText"], "")
