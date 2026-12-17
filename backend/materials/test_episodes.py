import copy
import json
from pathlib import Path

from django.core.management import call_command
from django.test import TestCase

from .auth import create_api_key
from .episodes import upsert_episode
from .models import Episode, EpisodeVocabularyReference, VocabularyItem
from .script_validation import ScriptValidationError, extract_references

SEED_PATH = Path(__file__).parent / "data" / "episodes.json"


def seed_document():
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    return data["episodes"][0]["script"]


class EpisodeImportTests(TestCase):
    def test_import_success_and_reference_index(self):
        call_command("import_locations")
        call_command("import_episodes")
        episode = Episode.objects.get(slug="egg-tart-transformation")
        self.assertEqual(episode.status, Episode.Status.PUBLISHED)
        self.assertEqual(episode.revision, 1)
        self.assertEqual(episode.format_version, "1")
        self.assertEqual(episode.location.slug, "home")
        indexed = {(ref.vocabulary.kind, ref.vocabulary.vocab_id)
                   for ref in episode.vocabulary_references.select_related("vocabulary")}
        self.assertEqual(indexed, extract_references(episode.script))
        # Spot-check each reference kind the seed script actually uses.
        for key in [("prop", "oven"), ("prop", "egg-tart"), ("character", "mother"),
                    ("background", "garden"), ("stage_mode", "magic"),
                    ("stage_mode", "cool"), ("effect", "slogan"),
                    ("action", "stirring"), ("word", "ta"), ("word", "nai"),
                    ("word", "bai"), ("word", "hong")]:
            self.assertIn(key, indexed)
        # The index answers "which episodes use the oven" without scanning.
        oven = VocabularyItem.objects.get(kind="prop", vocab_id="oven")
        self.assertEqual(
            [ref.episode.slug for ref in oven.episode_references.all()],
            ["egg-tart-transformation"])

    def test_reimport_unchanged_keeps_revision(self):
        call_command("import_locations")
        call_command("import_episodes")
        call_command("import_locations")
        call_command("import_episodes")
        episode = Episode.objects.get(slug="egg-tart-transformation")
        self.assertEqual(episode.revision, 1)
        self.assertEqual(EpisodeVocabularyReference.objects.filter(episode=episode).count(),
                         len(extract_references(episode.script)))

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
        self.assertEqual(
            by_id["s07-want-word"]["word"],
            {"fromRecord": "want",
             "map": {"egg-tart": "ta", "milk-custard": "nai"}})
        self.assertEqual(
            by_id["s20-product-word"]["word"]["fromRecord"], "product")
        self.assertEqual(by_id["s32-challenge-product"]["mode"], "challenge")
        self.assertEqual(by_id["s33-challenge-ma"]["word"], {"wordId": "ma"})
        self.assertEqual(
            set(document["words"]),
            {"ma", "ta", "nai", "kao", "bing", "mei", "tang", "bai",
             "mai", "hong"})
        # Drinks are barley / black tea again, and recap lines fill
        # placeholders from the choice and derivation records.
        self.assertEqual(
            [option["id"] for option in by_id["s28-drink"]["options"]],
            ["barley", "black-tea"])
        # R4b: dedicated pictures replace the borrowed ones, choice
        # cards carry large zhuyin, and the finished snack is one
        # prop whose kind/sauce parameters follow the records.
        self.assertEqual(
            [o["pictureId"] for o in by_id["s01-outfit"]["options"]],
            ["outfit-apron", "outfit-dress", "outfit-overalls"])
        self.assertEqual(
            [o["pictureId"] for o in by_id["s28-drink"]["options"]],
            ["barley-tea", "black-tea"])
        self.assertEqual(by_id["s06-want"]["options"][0]["zhuyin"], "ㄊㄚˇ")
        self.assertEqual(by_id["s09-stir"]["prop"], {"id": "mixing-bowl"})
        self.assertEqual(by_id["s14-guess"]["prop"], {"id": "dome"})
        self.assertEqual(
            by_id["s24-sauce-strawberry"]["prop"]["params"]["sauce"],
            {"fromRecord": "sauce"})
        self.assertEqual(by_id["s27-plate-done"]["prop"]["id"],
                         "plated-snack")
        for placeholder in ("{want}", "{method}", "{product}"):
            self.assertIn(placeholder, by_id["s18-explain-transform"]["text"])
        self.assertIn("{method}", by_id["s36-mother"]["text"])
        self.assertIn("{sauce}", by_id["s38-ending"]["text"])
        self.assertIn("{drink}", by_id["s38-ending"]["text"])

    def test_unknown_vocabulary_id_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][0]["options"][0]["pictureId"] = "no-such-prop"
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1", document, "home")
        self.assertIn("no-such-prop", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_invalid_jump_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][1]["next"] = "s99"
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1", document, "home")
        self.assertIn("s99", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_unknown_start_rejected(self):
        call_command("import_locations")
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["start"] = "nowhere"
        with self.assertRaises(ScriptValidationError):
            upsert_episode("bad-episode", "壞集", "published", "1", document, "home")
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_unsupported_format_version_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_episodes")
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "99", seed_document(), "home")
        self.assertIn("99", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_unknown_location_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_episodes")
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1",
                           seed_document(), "no-such-place")
        self.assertIn("no-such-place", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_missing_location_rejected_not_written(self):
        call_command("import_locations")
        call_command("import_episodes")
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1",
                           seed_document(), None)
        self.assertIn("missing", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_location_field_required_without_default(self):
        field = Episode._meta.get_field("location")
        self.assertFalse(field.null)
        self.assertFalse(field.has_default())


class EpisodeApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_locations")
        call_command("import_episodes")
        cls.raw_key = create_api_key("test-family")

    def get(self, url, key=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {key}"} if key is not None else {}
        return self.client.get(url, **headers)

    def test_episode_list_public_without_key(self):
        data = self.get("/api/v1/episodes").json()
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["results"][0]["id"], "egg-tart-transformation")
        self.assertEqual(data["results"][0]["title"], "小兔子做點心給媽媽")
        self.assertEqual(data["results"][0]["format_version"], "1")

    def test_episode_script_public_shape_matches_seed_document(self):
        response = self.get("/api/v1/episodes/egg-tart-transformation")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), seed_document())

    def test_unpublished_episode_not_exposed(self):
        upsert_episode("draft-episode", "草稿集", "draft", "1", seed_document(), "home")
        upsert_episode("review-episode", "待審集", "in_review", "1", seed_document(), "home")
        slugs = {item["id"] for item in self.get("/api/v1/episodes").json()["results"]}
        self.assertNotIn("draft-episode", slugs)
        self.assertNotIn("review-episode", slugs)
        self.assertEqual(self.get("/api/v1/episodes/draft-episode").status_code, 404)
        self.assertEqual(self.get("/api/v1/episodes/review-episode").status_code, 404)

    def test_vocabulary_kind_filter(self):
        data = self.get("/api/v1/vocabulary?kind=prop", self.raw_key).json()
        ids = {item["id"] for item in data["results"]}
        self.assertIn("egg-tart", ids)
        self.assertIn("oven", ids)
        self.assertTrue(all(item["kind"] == "prop" for item in data["results"]))
        words = self.get("/api/v1/vocabulary?kind=word", self.raw_key).json()
        self.assertEqual(
            {item["id"] for item in words["results"]},
            {"ma", "ta", "nai", "kao", "bing", "mei", "tang", "bai",
             "mai", "hong"})

    def test_vocabulary_unknown_kind_400(self):
        response = self.get("/api/v1/vocabulary?kind=nope", self.raw_key)
        self.assertEqual(response.status_code, 400)

    def test_vocabulary_still_requires_key_401(self):
        self.assertEqual(self.get("/api/v1/vocabulary").status_code, 401)
        self.assertEqual(self.get("/api/v1/vocabulary", "pap_wrong").status_code, 401)

    def test_unknown_episode_404(self):
        self.assertEqual(self.get("/api/v1/episodes/nope").status_code, 404)
