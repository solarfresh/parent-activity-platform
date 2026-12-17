import uuid

from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase

from .episodes import upsert_episode
from .models import Location
from .test_episodes import seed_document


class LocationImportTests(TestCase):
    def test_import_seed_locations(self):
        call_command("import_locations")
        self.assertEqual(Location.objects.count(), 2)
        home = Location.objects.get(name="家")
        self.assertIsInstance(home.id, uuid.UUID)
        self.assertIsInstance(home.world_id, uuid.UUID)
        self.assertEqual(home.learning_goal, "注音二拼")
        park = Location.objects.get(name="公園")
        # Both places belong to the same town (same world UUID).
        self.assertEqual(park.world_id, home.world_id)
        self.assertEqual(park.learning_goal, "社會參照")

    def test_id_unique(self):
        home = Location.objects.create(
            name="家", world_id=uuid.uuid4(), learning_goal="注音二拼")
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Location.objects.create(
                    id=home.id, name="家二", world_id=home.world_id,
                    learning_goal="注音二拼")

    def test_ordering_by_sort_order_then_name(self):
        world = uuid.uuid4()
        Location.objects.create(
            name="公園", world_id=world, learning_goal="社會參照", sort_order=2)
        Location.objects.create(
            name="家", world_id=world, learning_goal="注音二拼", sort_order=1)
        Location.objects.create(
            name="森林", world_id=world, learning_goal="觀察", sort_order=2)
        self.assertEqual(
            [location.name for location in Location.objects.all()],
            ["家", "公園", "森林"])

    def test_reimport_does_not_duplicate(self):
        call_command("import_locations")
        call_command("import_locations")
        self.assertEqual(Location.objects.count(), 2)


class LocationApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_episodes")

    def test_location_list_public_sorted_with_labels(self):
        response = self.client.get("/api/v1/locations")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["count"], 2)
        self.assertEqual([item["name"] for item in data["results"]],
                         ["家", "公園"])
        self.assertEqual([item["learning_goal"] for item in data["results"]],
                         ["注音二拼", "社會參照"])
        self.assertEqual([item["sort_order"] for item in data["results"]],
                         sorted(item["sort_order"] for item in data["results"]))
        for item in data["results"]:
            uuid.UUID(item["id"])
            uuid.UUID(item["world_id"])

    def test_location_episodes_only_published(self):
        home = Location.objects.get(name="家")
        draft_id = str(uuid.uuid4())
        upsert_episode(draft_id, "草稿集", "draft", "1", seed_document(),
                       str(home.id))
        data = self.client.get(f"/api/v1/locations/{home.id}/episodes").json()
        titles = {item["title"] for item in data["results"]}
        self.assertEqual(titles, {"小兔子做點心給媽媽"})
        for item in data["results"]:
            uuid.UUID(item["id"])
            self.assertEqual(item["location_id"], str(home.id))

        park = Location.objects.get(name="公園")
        park_data = self.client.get(
            f"/api/v1/locations/{park.id}/episodes").json()
        self.assertEqual({item["title"] for item in park_data["results"]},
                         {"先看一看，再問一問"})

    def test_unknown_location_404(self):
        self.assertEqual(
            self.client.get(f"/api/v1/locations/{uuid.uuid4()}/episodes")
            .status_code, 404)
        self.assertEqual(
            self.client.get("/api/v1/locations/nope/episodes").status_code,
            404)
