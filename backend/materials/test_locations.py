import uuid

from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.test import TestCase

from .models import Location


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
