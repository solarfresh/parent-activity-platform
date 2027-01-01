"""Storage behaviour of catalog media (US-097 T02).

Media files are content-addressed: the storage path embeds the
sha256 of the content, so the URL a client caches against changes
exactly when the file changes. These tests pin the store function's
contract — idempotent re-stores, one row per (item, name), changed
content moving the row to a new path — at the storage layer, and the
import-package behaviour (T03), the catalog API media field
(T05), and media serving (T04) below it.
"""

import hashlib
import json
import tempfile
from pathlib import Path

from django.core.files.storage import default_storage
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import AsyncClient, Client, TestCase, TransactionTestCase
from django.test import override_settings

from materials.models import CatalogItem, CatalogMedia
from materials.utils import store_catalog_media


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

    def test_store_with_label_records_it(self):
        media = store_catalog_media(
            self.item, "image", b"pic", "webp", label="一隻杯子")
        self.assertEqual(media.label, "一隻杯子")

    def test_store_audio_with_label_records_it(self):
        # Labels describe any media kind, audio included (US-079
        # D08): the field is shared, not picture-only.
        media = store_catalog_media(
            self.item, "line-1", b"mp3-bytes", "mp3", label="杯子的杯")
        self.assertEqual(media.label, "杯子的杯")

    def test_store_without_label_leaves_it_null(self):
        media = store_catalog_media(self.item, "image", b"pic", "webp")
        self.assertIsNone(media.label)

    def test_re_store_same_content_with_new_label_updates_label_only(self):
        first = store_catalog_media(
            self.item, "image", b"pic", "webp", label="舊說明")
        updated = store_catalog_media(
            self.item, "image", b"pic", "webp", label="新說明")
        self.assertEqual(first.pk, updated.pk)
        self.assertEqual(updated.file.name, first.file.name)
        self.assertEqual(updated.label, "新說明")
        self.assertEqual(CatalogMedia.objects.count(), 1)

    def test_empty_extension_raises(self):
        with self.assertRaises(ValueError):
            store_catalog_media(self.item, "image", b"data", "")
        with self.assertRaises(ValueError):
            store_catalog_media(self.item, "image", b"data", ".")


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class CatalogMediaImportTests(TestCase):
    """The import package carries media as media/<key>/<name>.<ext>
    next to the seed file (US-097 T03)."""

    CATALOG_ITEM = {
        "id": "11111111-1111-4111-8111-111111111111",
        "key": "prop-cup", "kind": "prop", "name": "杯子",
        "status": "published", "data": {},
    }

    def import_package(self, media_files=None, labels=None):
        tmp = tempfile.mkdtemp()
        seed_path = Path(tmp) / "situations.json"
        seed_path.write_text(json.dumps(
            {"catalog": [self.CATALOG_ITEM], "situations": []},
            ensure_ascii=False), encoding="utf-8")
        for relative, content in (media_files or {}).items():
            target = Path(tmp) / "media" / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        if labels is not None:
            labels_path = Path(tmp) / "media" / "labels.json"
            labels_path.parent.mkdir(parents=True, exist_ok=True)
            labels_path.write_text(
                json.dumps(labels, ensure_ascii=False), encoding="utf-8")
        call_command("import_situations", path=str(seed_path))

    def test_import_stores_media_on_the_catalog_item(self):
        self.import_package({"prop-cup/image.webp": b"pic-bytes"})
        media = CatalogMedia.objects.get()
        self.assertEqual(media.catalog_item.key, "prop-cup")
        self.assertEqual(media.name, "image")
        self.assertEqual(
            media.content_hash, hashlib.sha256(b"pic-bytes").hexdigest())
        self.assertTrue(default_storage.exists(media.file.name))

    def test_import_without_media_directory_imports_as_before(self):
        self.import_package()
        self.assertEqual(CatalogItem.objects.count(), 1)
        self.assertEqual(CatalogMedia.objects.count(), 0)

    def test_import_with_unknown_media_key_fails_and_writes_nothing(self):
        with self.assertRaises(CommandError) as caught:
            self.import_package({"no-such-key/image.webp": b"pic"})
        self.assertIn("no-such-key", str(caught.exception))
        # The whole batch rolls back, like any other seed error.
        self.assertEqual(CatalogItem.objects.count(), 0)
        self.assertEqual(CatalogMedia.objects.count(), 0)

    def test_import_carries_label_from_labels_json(self):
        self.import_package(
            {"prop-cup/image.webp": b"pic-bytes"},
            labels={"prop-cup/image": "一隻杯子"})
        self.assertEqual(CatalogMedia.objects.get().label, "一隻杯子")

    def test_import_without_labels_json_stores_media_with_null_label(self):
        self.import_package({"prop-cup/image.webp": b"pic-bytes"})
        self.assertIsNone(CatalogMedia.objects.get().label)

    def test_label_only_change_does_not_bump_item_version(self):
        # Labels are descriptions, not playback content (US-079
        # D08): editing one must not change the item's version or
        # content hash.
        self.import_package(
            {"prop-cup/image.webp": b"pic-bytes"},
            labels={"prop-cup/image": "一隻杯子"})
        item = CatalogItem.objects.get(key="prop-cup")
        self.import_package(
            {"prop-cup/image.webp": b"pic-bytes"},
            labels={"prop-cup/image": "一隻紅色杯子"})
        item.refresh_from_db()
        self.assertEqual(item.version, 1)
        self.assertEqual(CatalogMedia.objects.get().label, "一隻紅色杯子")

    def test_importing_the_same_package_twice_keeps_one_media_row(self):
        self.import_package({"prop-cup/image.webp": b"pic-bytes"})
        self.import_package({"prop-cup/image.webp": b"pic-bytes"})
        self.assertEqual(CatalogMedia.objects.count(), 1)


class CatalogMediaApiTests(TransactionTestCase):
    """The catalog response carries each item's media by name
    (US-097 T05), each value holding the URL and the media's
    optional label (US-079 D08). Async client, like
    test_async_views: the catalog view is async and reads
    prefetched relations."""

    async def test_published_item_carries_media_urls_by_name(self):
        item = await CatalogItem.objects.acreate(
            kind="prop", key="prop-cup", name="杯子", status="published")
        digest = hashlib.sha256(b"pic-bytes").hexdigest()
        path = f"catalog/prop-cup/image/{digest}.webp"
        await CatalogMedia.objects.acreate(
            catalog_item=item, name="image", file=path,
            content_hash=digest)
        await CatalogMedia.objects.acreate(
            catalog_item=item, name="back", file="catalog/prop-cup/back/x.webp",
            content_hash=hashlib.sha256(b"back").hexdigest())
        response = await AsyncClient().get("/api/v1/catalog")
        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        entry = next(r for r in results if r["key"] == "prop-cup")
        self.assertEqual(set(entry["media"]), {"image", "back"})
        self.assertTrue(entry["media"]["image"]["url"].endswith(path))
        self.assertIsNone(entry["media"]["image"]["label"])

    async def test_published_item_carries_media_label(self):
        item = await CatalogItem.objects.acreate(
            kind="prop", key="prop-cup", name="杯子", status="published")
        digest = hashlib.sha256(b"pic-bytes").hexdigest()
        await CatalogMedia.objects.acreate(
            catalog_item=item, name="image",
            file=f"catalog/prop-cup/image/{digest}.webp",
            content_hash=digest, label="一隻杯子")
        response = await AsyncClient().get("/api/v1/catalog")
        results = response.json()["results"]
        entry = next(r for r in results if r["key"] == "prop-cup")
        self.assertEqual(entry["media"]["image"]["label"], "一隻杯子")

    async def test_published_item_without_media_gets_empty_object(self):
        await CatalogItem.objects.acreate(
            kind="prop", key="prop-cup", name="杯子", status="published")
        response = await AsyncClient().get("/api/v1/catalog")
        results = response.json()["results"]
        entry = next(r for r in results if r["key"] == "prop-cup")
        self.assertEqual(entry["media"], {})

    async def test_draft_item_and_its_media_stay_out_of_the_response(self):
        item = await CatalogItem.objects.acreate(
            kind="prop", key="prop-draft", name="草稿", status="draft")
        await CatalogMedia.objects.acreate(
            catalog_item=item, name="image",
            file="catalog/prop-draft/image/x.webp",
            content_hash=hashlib.sha256(b"x").hexdigest())
        response = await AsyncClient().get("/api/v1/catalog")
        keys = [r["key"] for r in response.json()["results"]]
        self.assertNotIn("prop-draft", keys)


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class CatalogMediaServingTests(TestCase):
    """Media URLs resolve to the stored bytes in every environment
    (US-097 T04): Django serves media itself, WhiteNoise covers only
    static files."""

    def test_stored_media_is_served_at_its_url(self):
        item = CatalogItem.objects.create(
            kind="prop", key="prop-cup", name="杯子", status="published")
        media = store_catalog_media(item, "image", b"pic-bytes", "webp")
        response = Client().get(media.file.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), b"pic-bytes")

    def test_webp_media_is_served_as_image_webp(self):
        # Regression (found in US-079 T08 acceptance): Python's
        # built-in mimetypes map has no .webp, so on a system
        # without /etc/mime.types the serve view labels catalog
        # pictures application/octet-stream and browsers download
        # them instead of rendering. settings.py registers the
        # type; this asserts the served header carries it.
        item = CatalogItem.objects.create(
            kind="prop", key="prop-cup", name="杯子", status="published")
        media = store_catalog_media(item, "image", b"pic-bytes", "webp")
        response = Client().get(media.file.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "image/webp")

    def test_missing_media_path_is_404(self):
        response = Client().get("/media/catalog/nope/missing.webp")
        self.assertEqual(response.status_code, 404)


class SeedPackageAudioMediaTests(TestCase):
    """US-098 T02: the seed package carries every line recording on
    its speaker's character item (placement 甲案: all recordings hang
    on the speaker, media name = the full line key), so the catalog
    API can hand the player a URL for each of the 232 keys the
    frontend registry used to compile in.

    US-111 T01 moved the 148 seek lines off the characters: each is
    now a dialogue item carrying its recording as ``audio`` media, so
    the character items keep the remaining 84 recordings."""

    def setUp(self):
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")

    def audio_names(self, item_key):
        item = CatalogItem.objects.get(key=item_key)
        return {
            media.name
            for media in item.media_files.all()
            if media.file.name.endswith(".mp3")
        }

    def test_seed_package_registers_all_line_recordings(self):
        data_dir = Path(__file__).resolve().parents[2] / "materials" / "data"
        for item_key, speaker in (
            ("character-mimi", "mimi"),
            ("character-buzto", "buzto"),
        ):
            package_names = {
                path.stem
                for path in (data_dir / "media" / item_key).glob("*.mp3")
            }
            self.assertTrue(package_names, f"no audio packaged for {item_key}")
            self.assertEqual(self.audio_names(item_key), package_names)
        total = sum(
            len(self.audio_names(key))
            for key in ("character-mimi", "character-buzto")
        )
        self.assertEqual(total, 84)

    def test_seek_recordings_live_on_dialogue_items(self):
        # Seek lines only: the S4 hint items (US-112 T02) are dialogue
        # items too, but their recordings land with the S4 tracker's
        # T03, so they carry no audio media yet.
        dialogue = CatalogItem.objects.filter(
            kind="dialogue", key__contains="-seek-")
        self.assertEqual(dialogue.count(), 148)
        for item in dialogue:
            self.assertEqual(self.audio_names(item.key), {"audio"})

    def test_sample_recordings_resolve_to_stored_mp3_urls(self):
        samples = (
            ("character-mimi", "mimi-courtyard-wind-scattered"),
            ("dialogue-mimi-seek-cup-found", "audio"),
            ("character-mimi", "mimi-zhuyin-symbol-b"),
            ("character-buzto", "buzto-courtyard-swap-card"),
            ("dialogue-buzto-seek-cup-guide", "audio"),
        )
        for item_key, name in samples:
            item = CatalogItem.objects.get(key=item_key)
            media = item.media_files.get(name=name)
            self.assertTrue(media.file.name.endswith(".mp3"))
            self.assertTrue(default_storage.exists(media.file.name))
