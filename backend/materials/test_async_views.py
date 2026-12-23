import uuid

from django.test import AsyncClient, TransactionTestCase

from iam.auth import hash_key
from iam.models import ApiKey
from .models import Activity, Location, Stage, VocabularyItem


# The API views are async (ASGI, tracker T01). The existing sync-client
# tests still pass through Django's sync adaptation, so these tests use
# AsyncClient to exercise the real async path: async middleware, the
# async API-key decorator, async ORM iteration, and serializers reading
# prefetched relations inside the event loop. TransactionTestCase is
# required for async database tests (TestCase's atomic block is sync).
class AsyncApiTests(TransactionTestCase):
    async def test_public_location_list_and_cors_header(self):
        world = uuid.uuid4()
        await Location.objects.acreate(
            name="家", world_id=world, sort_order=1)
        response = await AsyncClient().get(
            "/api/v1/locations", headers={"Origin": "https://example.com"})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["count"], 1)
        self.assertEqual(data["results"][0]["name"], "家")
        self.assertEqual(data["results"][0]["worldId"], str(world))
        # django-cors-headers (tracker T04): CORS headers answer an
        # Origin-carrying cross-origin request; default config allows
        # every origin.
        self.assertEqual(
            response.headers["Access-Control-Allow-Origin"], "*")

    async def test_preflight_options_answered_with_cors_headers(self):
        # A real browser preflight: Origin plus the requested method
        # and headers. django-cors-headers answers it before the view
        # (200; the hand-written middleware used 204).
        response = await AsyncClient().options(
            "/api/v1/locations",
            headers={
                "Origin": "https://example.com",
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "authorization",
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["Access-Control-Allow-Origin"], "*")
        self.assertEqual(
            response.headers["Access-Control-Allow-Methods"], "GET, OPTIONS")
        self.assertIn(
            "authorization",
            response.headers["Access-Control-Allow-Headers"].lower())

    async def test_api_key_required_and_accepted(self):
        await ApiKey.objects.acreate(
            name="family", key_hash=hash_key("pap_test-key"))
        client = AsyncClient()
        unauthorized = await client.get("/api/v1/stages")
        self.assertEqual(unauthorized.status_code, 401)
        authorized = await client.get(
            "/api/v1/stages", headers={"Authorization": "Bearer pap_test-key"})
        self.assertEqual(authorized.status_code, 200)
        self.assertEqual(authorized.json()["count"], 0)

    async def test_vocabulary_catalog_is_public(self):
        # US-078 D06: the catalog serves published vocabulary only
        # and is public (players load it before sign-in); the family
        # API key gate on the agent resources must not block it.
        await ApiKey.objects.acreate(
            name="family", key_hash=hash_key("pap_test-key"))
        await VocabularyItem.objects.acreate(
            key="character-test-cat", kind=VocabularyItem.Kind.CHARACTER,
            name="測試貓", status=VocabularyItem.Status.PUBLISHED)
        response = await AsyncClient().get("/api/v1/vocabulary")
        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual([item["key"] for item in results],
                         ["character-test-cat"])

    async def test_activity_list_reads_prefetched_stage_ids(self):
        await ApiKey.objects.acreate(
            name="family", key_hash=hash_key("pap_test-key"))
        stage = await Stage.objects.acreate(
            direction="R", direction_name="閱讀", name="R1", description="",
            pass_evidence="", stuck_tip="", version="1")
        activity = await Activity.objects.acreate(
            name="活動", category="閱讀", summary="", difficulty_min=1,
            difficulty_max=2, common_practice="", observation="", version="1")
        await activity.stages.aadd(stage)
        response = await AsyncClient().get(
            "/api/v1/activities",
            headers={"Authorization": "Bearer pap_test-key"})
        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["stageIds"], [str(stage.id)])

    async def test_unknown_location_situations_404(self):
        response = await AsyncClient().get(
            f"/api/v1/locations/{uuid.uuid4()}/situations")
        self.assertEqual(response.status_code, 404)

    async def test_post_is_method_not_allowed(self):
        response = await AsyncClient().post("/api/v1/locations")
        self.assertEqual(response.status_code, 405)
