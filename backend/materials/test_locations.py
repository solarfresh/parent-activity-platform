from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase

from .models import Location


class LocationImportTests(TestCase):
    def test_import_seed_locations(self):
        call_command("import_locations")
        self.assertEqual(Location.objects.count(), 2)
        home = Location.objects.get(slug="home")
        self.assertEqual(home.name, "家")
        self.assertEqual(home.world_id, "strawberry-town")
        self.assertEqual(home.learning_goal, "注音二拼")
        park = Location.objects.get(slug="park")
        self.assertEqual(park.name, "公園")
        self.assertEqual(park.world_id, "strawberry-town")
        self.assertEqual(park.learning_goal, "社會參照")

    def test_slug_unique(self):
        Location.objects.create(
            slug="home", name="家", world_id="strawberry-town",
            learning_goal="注音二拼")
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Location.objects.create(
                    slug="home", name="家二", world_id="strawberry-town",
                    learning_goal="注音二拼")

    def test_ordering_by_sort_order_then_slug(self):
        Location.objects.create(
            slug="park", name="公園", world_id="strawberry-town",
            learning_goal="社會參照", sort_order=2)
        Location.objects.create(
            slug="home", name="家", world_id="strawberry-town",
            learning_goal="注音二拼", sort_order=1)
        Location.objects.create(
            slug="forest", name="森林", world_id="strawberry-town",
            learning_goal="觀察", sort_order=2)
        self.assertEqual(
            [location.slug for location in Location.objects.all()],
            ["home", "forest", "park"])

    def test_reimport_does_not_duplicate(self):
        call_command("import_locations")
        call_command("import_locations")
        self.assertEqual(Location.objects.count(), 2)
