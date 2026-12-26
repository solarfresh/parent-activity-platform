"""Version and content-hash behaviour of the catalog write path.

US-088 T02 (A13 cache contract): a catalog item's version starts
at 1 and bumps only when a playback-affecting field changes; the
write path detects the change by comparing content hashes, so
re-importing unchanged seed data never churns versions.
"""

import uuid

from django.test import TestCase

from materials.models import CatalogItem
from materials.utils import content_hash_for, upsert_catalog_item


class CatalogVersioningTests(TestCase):
    def test_create_starts_at_version_one_with_hash_recorded(self):
        item = upsert_catalog_item(
            "prop", uuid.uuid4(), "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-cup")
        self.assertEqual(item.version, 1)
        self.assertEqual(
            item.content_hash,
            content_hash_for("prop", "杯子", {"glyph": "ㄅ"}))

    def test_rewrite_with_same_content_keeps_version(self):
        item_id = uuid.uuid4()
        upsert_catalog_item(
            "prop", item_id, "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-cup")
        item = upsert_catalog_item(
            "prop", item_id, "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-cup")
        self.assertEqual(item.version, 1)

    def test_changed_data_bumps_version(self):
        item_id = uuid.uuid4()
        upsert_catalog_item(
            "prop", item_id, "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-cup")
        item = upsert_catalog_item(
            "prop", item_id, "杯子", "published",
            data={"glyph": "ㄆ"}, key="prop-cup")
        self.assertEqual(item.version, 2)

    def test_status_only_change_keeps_version(self):
        item_id = uuid.uuid4()
        upsert_catalog_item(
            "prop", item_id, "杯子", "draft",
            data={"glyph": "ㄅ"}, key="prop-cup")
        item = upsert_catalog_item(
            "prop", item_id, "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-cup")
        self.assertEqual(item.version, 1)
        self.assertEqual(item.status, "published")

    def test_legacy_row_without_hash_records_hash_without_bump(self):
        item = CatalogItem.objects.create(
            id=uuid.uuid4(), kind="prop", key="prop-legacy",
            name="杯子", status="published",
            data={"glyph": "ㄅ"}, version=3, content_hash="")
        item = upsert_catalog_item(
            "prop", item.id, "杯子", "published",
            data={"glyph": "ㄅ"}, key="prop-legacy")
        self.assertEqual(item.version, 3)
        self.assertNotEqual(item.content_hash, "")
