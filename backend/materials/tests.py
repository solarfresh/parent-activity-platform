import copy
import json
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from .auth import create_api_key, hash_key
from .management.commands.import_slice import validate
from .models import ApiKey

SLICE_PATH = Path(__file__).parent / "data" / "slice.json"


class ApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_slice")
        cls.raw_key = create_api_key("test-family")

    def get(self, url, key=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {key}"} if key is not None else {}
        return self.client.get(url, **headers)

    def test_stages_list(self):
        response = self.get("/api/v1/stages", self.raw_key)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["count"], 8)
        self.assertTrue(data["version"])
        self.assertEqual(data["results"][0]["code"], "R1")
        self.assertIn("observation", data["results"][0])

    def test_stages_filter_direction(self):
        data = self.get("/api/v1/stages?direction=E", self.raw_key).json()
        self.assertEqual([s["code"] for s in data["results"]], ["E1", "E2", "E3"])

    def test_activities_filtered_by_stage(self):
        data = self.get("/api/v1/activities?stage=E2", self.raw_key).json()
        names = {a["name"] for a in data["results"]}
        self.assertEqual(names, {"卡通延伸", "生活短句", "英文兒歌"})

    def test_combo_five_detail_includes_observation(self):
        response = self.get("/api/v1/combos/combo-5-english-song-shared-reading", self.raw_key)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "英文兒歌＋共讀繪本")
        self.assertIn("第一次分心", data["observation"])
        self.assertEqual(len(data["steps"]), 2)

    def test_unknown_id_404(self):
        self.assertEqual(self.get("/api/v1/activities/nope", self.raw_key).status_code, 404)
        self.assertEqual(self.get("/api/v1/stages/Z9", self.raw_key).status_code, 404)

    def test_missing_and_wrong_key_401(self):
        self.assertEqual(self.get("/api/v1/stages").status_code, 401)
        self.assertEqual(self.get("/api/v1/stages", "pap_wrong").status_code, 401)

    def test_revoked_key_401(self):
        raw = create_api_key("revoke-me")
        self.assertEqual(self.get("/api/v1/stages", raw).status_code, 200)
        call_command("revoke_api_key", "revoke-me")
        self.assertEqual(self.get("/api/v1/stages", raw).status_code, 401)
        self.assertFalse(ApiKey.objects.get(key_hash=hash_key(raw)).is_active)

    def test_services_list(self):
        data = self.get("/api/v1/services", self.raw_key).json()
        self.assertEqual(data["count"], 5)


class SeedValidationTests(TestCase):
    def load(self):
        return json.loads(SLICE_PATH.read_text(encoding="utf-8"))

    def test_missing_field_fails(self):
        data = self.load()
        del data["activities"][0]["observation"]
        with self.assertRaises(CommandError):
            validate(data)

    def test_unknown_stage_reference_fails(self):
        data = self.load()
        data = copy.deepcopy(data)
        data["combos"][0]["stage_codes"] = ["R1", "Z9"]
        with self.assertRaises(CommandError):
            validate(data)
