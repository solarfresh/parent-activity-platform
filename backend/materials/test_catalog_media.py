"""Storage behaviour of catalog media (US-097 T02).

Media files are content-addressed: the storage path embeds the
sha256 of the content, so the URL a client caches against changes
exactly when the file changes. These tests pin the store function's
contract — idempotent re-stores, one row per (item, name), changed
content moving the row to a new path — at the storage layer; import
(T03) and serving (T04) add their cases to this file later.
"""

import hashlib
import tempfile

from django.core.files.storage import default_storage
from django.test import TestCase, override_settings

from .models import CatalogItem, CatalogMedia
from .utils import store_catalog_media


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class CatalogMediaStoreTests(TestCase):
    def setUp(self):
        self.item = CatalogItem.objects.create(
            kind="prop", key="prop-cup", name="杯子", status="published")

    def test_store_new_media_writes_content_addressed_file(self):
        content = b"fake-webp-bytes"
        media = store_catalog_media(self.item, "image", content, "webp")
        digest = hashlib.sha256(content).hexdigest()
        self.assertEqual(media.content_hash, digest)
        self.assertEqual(
            media.file.name, f"catalog/prop-cup/image/{digest}.webp")
        self.assertTrue(default_storage.exists(media.file.name))
        with default_storage.open(media.file.name, "rb") as stored:
            self.assertEqual(stored.read(), content)

    def test_store_same_content_again_is_idempotent(self):
        first = store_catalog_media(self.item, "image", b"same", "webp")
        second = store_catalog_media(self.item, "image", b"same", "webp")
        self.assertEqual(first.pk, second.pk)
        self.assertEqual(CatalogMedia.objects.count(), 1)

    def test_store_changed_content_updates_row_to_new_path(self):
        first = store_catalog_media(self.item, "image", b"v1", "webp")
        old_path = first.file.name
        updated = store_catalog_media(self.item, "image", b"v2", "webp")
        self.assertEqual(first.pk, updated.pk)
        self.assertNotEqual(updated.file.name, old_path)
        self.assertEqual(
            updated.content_hash, hashlib.sha256(b"v2").hexdigest())
        self.assertTrue(default_storage.exists(updated.file.name))
        # The old file stays on disk; cleanup is out of scope (T02).
        self.assertTrue(default_storage.exists(old_path))

    def test_same_content_under_another_name_is_independent(self):
        store_catalog_media(self.item, "image", b"same", "webp")
        store_catalog_media(self.item, "back", b"same", "webp")
        self.assertEqual(CatalogMedia.objects.count(), 2)

    def test_empty_extension_raises(self):
        with self.assertRaises(ValueError):
            store_catalog_media(self.item, "image", b"data", "")
        with self.assertRaises(ValueError):
            store_catalog_media(self.item, "image", b"data", ".")
