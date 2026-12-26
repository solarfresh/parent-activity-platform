import copy
import json
import uuid
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from iam.auth import create_api_key, hash_key
from materials.management.commands.import_slice import validate
from iam.models import ApiKey

SLICE_PATH = Path(__file__).resolve().parents[2] / "materials" / "data" / "slice.json"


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
        self.assertEqual(data["results"][0]["name"], "聽完短故事")
        uuid.UUID(data["results"][0]["id"])
        self.assertIn("observation", data["results"][0])

    def test_stages_filter_direction(self):
        data = self.get("/api/v1/stages?direction=E", self.raw_key).json()
        self.assertEqual([s["name"] for s in data["results"]],
                         ["聽懂與反應", "跟唸短句", "主動使用"])

    def test_activities_filtered_by_stage(self):
        stages = self.get("/api/v1/stages?direction=E", self.raw_key).json()["results"]
        stage_id = next(s["id"] for s in stages if s["name"] == "跟唸短句")
        data = self.get(f"/api/v1/activities?stage={stage_id}", self.raw_key).json()
        names = {a["name"] for a in data["results"]}
        self.assertEqual(names, {"卡通延伸", "生活短句", "英文兒歌"})

    def test_combo_five_detail_includes_observation(self):
        combos = self.get("/api/v1/combos", self.raw_key).json()["results"]
        combo_id = next(c["id"] for c in combos if c["name"] == "英文兒歌＋共讀繪本")
        response = self.get(f"/api/v1/combos/{combo_id}", self.raw_key)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "英文兒歌＋共讀繪本")
        self.assertIn("第一次分心", data["observation"])
        self.assertEqual(len(data["steps"]), 2)

    def test_unknown_id_404(self):
        self.assertEqual(self.get("/api/v1/activities/nope", self.raw_key).status_code, 404)
        self.assertEqual(
            self.get(f"/api/v1/activities/{uuid.uuid4()}", self.raw_key).status_code, 404)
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

    def test_api_keys_are_camel_case(self):
        # T04a: serializer output is camelCase everywhere, including
        # nested JSON content (observation, variants, combo steps).
        def snake_keys(value):
            if isinstance(value, dict):
                return [key for key in value if "_" in key] + [
                    found for item in value.values() for found in snake_keys(item)]
            if isinstance(value, list):
                return [found for item in value for found in snake_keys(item)]
            return []

        for url in ("/api/v1/stages", "/api/v1/activities",
                    "/api/v1/combos", "/api/v1/services"):
            data = self.get(url, self.raw_key).json()
            self.assertEqual(snake_keys(data["results"]), [], url)
        stage = self.get("/api/v1/stages", self.raw_key).json()["results"][0]
        self.assertIn("directionName", stage)
        self.assertIn("passCriteria", stage["observation"])
        activity = self.get("/api/v1/activities", self.raw_key).json()["results"][0]
        self.assertIn("stageIds", activity)
        self.assertIn("stageCode", activity["variants"][0])
        combo = self.get("/api/v1/combos", self.raw_key).json()["results"][0]
        self.assertIn("activityId", combo["steps"][0])
        service = self.get("/api/v1/services", self.raw_key).json()["results"][0]
        self.assertIn("activityIds", service)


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
        data["combos"][0]["stage_ids"] = [data["stages"][0]["id"], str(uuid.uuid4())]
        with self.assertRaises(CommandError):
            validate(data)
