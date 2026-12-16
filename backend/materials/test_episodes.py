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
        call_command("import_episodes")
        episode = Episode.objects.get(slug="egg-tart-transformation")
        self.assertEqual(episode.status, Episode.Status.PUBLISHED)
        self.assertEqual(episode.revision, 1)
        self.assertEqual(episode.format_version, "1")
        indexed = {(ref.vocabulary.kind, ref.vocabulary.vocab_id)
                   for ref in episode.vocabulary_references.select_related("vocabulary")}
        self.assertEqual(indexed, extract_references(episode.script))
        # Spot-check each reference kind the seed script actually uses.
        for key in [("prop", "oven"), ("prop", "egg-tart"), ("character", "mother"),
                    ("background", "garden"), ("stage_mode", "magic"),
                    ("action", "stirring"), ("word", "ta")]:
            self.assertIn(key, indexed)
        # The index answers "which episodes use the oven" without scanning.
        oven = VocabularyItem.objects.get(kind="prop", vocab_id="oven")
        self.assertEqual(
            [ref.episode.slug for ref in oven.episode_references.all()],
            ["egg-tart-transformation"])

    def test_reimport_unchanged_keeps_revision(self):
        call_command("import_episodes")
        call_command("import_episodes")
        episode = Episode.objects.get(slug="egg-tart-transformation")
        self.assertEqual(episode.revision, 1)
        self.assertEqual(EpisodeVocabularyReference.objects.filter(episode=episode).count(),
                         len(extract_references(episode.script)))

    def test_unknown_vocabulary_id_rejected_not_written(self):
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][1]["options"][0]["pictureId"] = "no-such-prop"
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1", document)
        self.assertIn("no-such-prop", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_invalid_jump_rejected_not_written(self):
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["scenes"][0]["segments"][0]["next"] = "s99"
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "1", document)
        self.assertIn("s99", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_unknown_start_rejected(self):
        call_command("import_episodes")
        document = copy.deepcopy(seed_document())
        document["start"] = "nowhere"
        with self.assertRaises(ScriptValidationError):
            upsert_episode("bad-episode", "壞集", "published", "1", document)
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())

    def test_unsupported_format_version_rejected_not_written(self):
        call_command("import_episodes")
        with self.assertRaises(ScriptValidationError) as caught:
            upsert_episode("bad-episode", "壞集", "published", "99", seed_document())
        self.assertIn("99", str(caught.exception))
        self.assertFalse(Episode.objects.filter(slug="bad-episode").exists())


class EpisodeApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_episodes")
        cls.raw_key = create_api_key("test-family")

    def get(self, url, key=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {key}"} if key is not None else {}
        return self.client.get(url, **headers)

    def test_episode_list_public_without_key(self):
        data = self.get("/api/v1/episodes").json()
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["results"][0]["id"], "egg-tart-transformation")
        self.assertEqual(data["results"][0]["title"], "蛋塔奶酪變身")
        self.assertEqual(data["results"][0]["format_version"], "1")

    def test_episode_script_public_shape_matches_seed_document(self):
        response = self.get("/api/v1/episodes/egg-tart-transformation")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), seed_document())

    def test_unpublished_episode_not_exposed(self):
        upsert_episode("draft-episode", "草稿集", "draft", "1", seed_document())
        upsert_episode("review-episode", "待審集", "in_review", "1", seed_document())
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
        self.assertEqual({item["id"] for item in words["results"]}, {"ma", "ta", "tang"})

    def test_vocabulary_unknown_kind_400(self):
        response = self.get("/api/v1/vocabulary?kind=nope", self.raw_key)
        self.assertEqual(response.status_code, 400)

    def test_vocabulary_still_requires_key_401(self):
        self.assertEqual(self.get("/api/v1/vocabulary").status_code, 401)
        self.assertEqual(self.get("/api/v1/vocabulary", "pap_wrong").status_code, 401)

    def test_unknown_episode_404(self):
        self.assertEqual(self.get("/api/v1/episodes/nope").status_code, 404)
