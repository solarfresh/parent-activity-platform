"""US-088 T04: the script response carries the catalog manifest.

The manifest is the A13 contract the loading layer builds on: every
catalog key the script references (the reference index the write path
maintains), each with the item's *current* version, sorted by key. It
is derived at response time by the script serializer from the
prefetched reference index — never stored in the document.
"""
import json
from pathlib import Path

from django.core.management import call_command
from django.test import TestCase

from materials.models import CatalogItem, LearningSituation
from materials.script_validation import (
    ScriptValidationError, _record_option_references,
    extract_references, validate_script_document)
from materials.utils import upsert_catalog_item

SEED_PATH = Path(__file__).resolve().parents[2] / "materials" / "data" / "situations.json"
LAYERED_TITLE = "大樹下聽音找卡"


def import_seed():
    call_command("import_locations")
    call_command("import_events")
    call_command("import_situations")


def layered_situation():
    return LearningSituation.objects.get(title=LAYERED_TITLE)


class ScriptManifestTests(TestCase):
    def setUp(self):
        import_seed()
        self.situation = layered_situation()

    def get_script(self, situation):
        # The sync test client exercises the async views through
        # Django's sync adaptation, as in test_situations.
        response = self.client.get(f"/api/v1/situations/{situation.id}")
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_manifest_lists_all_referenced_keys_with_current_versions(self):
        data = self.get_script(self.situation)
        entries = data["manifest"]["catalog"]
        expected = {}
        for kind, item_id in extract_references(self.situation.script):
            item = CatalogItem.objects.get(kind=kind, id=item_id)
            expected[item.key] = item.version
        self.assertEqual(
            {entry["key"]: entry["version"] for entry in entries},
            expected)
        # Deterministic order for the loading layer's batching.
        self.assertEqual([entry["key"] for entry in entries],
                         sorted(expected))

    def test_manifest_includes_picture_referenced_only_by_a_layer(self):
        # The scattered-card picture in the courtyard scene is
        # referenced only from a scene layer's id; before the
        # extractor learned to walk layers, the reference index (and
        # therefore the manifest) missed it entirely.
        picture = CatalogItem.objects.get(
            id="a4550396-1e04-41fc-aae3-76dee23bfe8d")
        data = self.get_script(self.situation)
        keys = [entry["key"] for entry in data["manifest"]["catalog"]]
        self.assertIn(picture.key, keys)

    def test_manifest_reflects_version_bump_without_reimport(self):
        # A catalog item changing anywhere must show up in every
        # referencing script's manifest immediately: versions are
        # read live, not snapshotted at the script's import time.
        data = self.get_script(self.situation)
        first = data["manifest"]["catalog"][0]
        item = CatalogItem.objects.get(key=first["key"])
        self.assertEqual(first["version"], item.version)
        upsert_catalog_item(
            item.kind, item.id, item.name, item.status,
            {**(item.data or {}), "manifestProbe": True}, item.key)
        bumped = CatalogItem.objects.get(key=first["key"])
        self.assertEqual(bumped.version, item.version + 1)
        data = self.get_script(self.situation)
        versions = {entry["key"]: entry["version"]
                    for entry in data["manifest"]["catalog"]}
        self.assertEqual(versions[first["key"]], bumped.version)

    def test_reimport_does_not_duplicate_manifest_entries(self):
        call_command("import_situations")
        data = self.get_script(self.situation)
        keys = [entry["key"] for entry in data["manifest"]["catalog"]]
        self.assertEqual(len(keys), len(set(keys)))

    def test_document_passes_through_and_manifest_is_response_only(self):
        data = self.get_script(self.situation)
        for key, value in self.situation.script.items():
            self.assertEqual(data[key], value)
        self.assertIn("manifest", data)
        self.situation.refresh_from_db()
        self.assertNotIn("manifest", self.situation.script)

    def test_unpublished_situation_returns_404_without_manifest(self):
        self.situation.status = LearningSituation.Status.DRAFT
        self.situation.save(update_fields=["status"])
        response = self.client.get(f"/api/v1/situations/{self.situation.id}")
        self.assertEqual(response.status_code, 404)
        self.assertNotIn("manifest", response.content.decode())


class RecordBacktrackingTests(TestCase):
    """US-088 T05 (D11/D13): the fromRecord backtracking rule.

    A seek segment resolves its target from a record at runtime, so
    the reference set must contain the whole option set of the
    choice that wrote the record — spelled out as its own rule in
    script_validation, not left to the unconditional option scan
    happening to cover the same items. US-101's publication
    validation will call the same rule.
    """

    def document(self):
        return {"scenes": [{
            "id": "scene-1",
            "segments": [
                {"id": "pick", "type": "choice", "recordAs": "symbol",
                 "options": [
                     {"id": "cup", "kind": "item",
                      "itemId": "prop-cup-id"},
                     {"id": "door", "kind": "item",
                      "itemId": "prop-door-id"}]},
                {"id": "seek", "type": "seek", "fromRecord": "symbol"},
            ]}]}

    def test_backtracking_collects_the_source_choice_options(self):
        self.assertEqual(
            _record_option_references(self.document(), "symbol"),
            {("prop", "prop-cup-id"), ("prop", "prop-door-id")})

    def test_backtracking_ignores_a_decorative_picture_id(self):
        # US-105: backtracking follows itemId only. A text option's
        # pictureId is a decorative direct reference; it must never
        # enter a seek's possible set.
        document = self.document()
        document["scenes"][0]["segments"][0]["options"].append(
            {"id": "note", "kind": "text",
             "pictureId": "prop-note-picture-id"})
        self.assertEqual(
            _record_option_references(document, "symbol"),
            {("prop", "prop-cup-id"), ("prop", "prop-door-id")})
        self.assertIn(("prop", "prop-note-picture-id"),
                      extract_references(document))

    def test_backtracking_unknown_record_collects_nothing(self):
        self.assertEqual(
            _record_option_references(self.document(), "missing"), set())

    def test_extracted_references_include_the_possible_set(self):
        references = extract_references(self.document())
        self.assertTrue(
            _record_option_references(self.document(), "symbol")
            <= references)

    def test_seed_seek_possible_set_is_in_the_reference_set(self):
        # Regression pin on the real seed: the layered episode's
        # seek resolves "symbol" against the pick segment's 37
        # anchor cards; every one must be in the reference set (and
        # so in the manifest), before and after the explicit rule.
        import_seed()
        document = layered_situation().script
        possible = _record_option_references(document, "symbol")
        self.assertEqual(len(possible), 37)
        self.assertTrue(possible <= extract_references(document))


class ChoiceOptionKindValidationTests(TestCase):
    """US-105: kind/field consistency for choice options.

    The write path rejects a document whose options mix the two
    kinds' fields up (architecture decision 2026-12-26): an item
    option must carry itemId and no pictureId, a text option must
    carry no itemId, and a choice a seek resolves through
    fromRecord must be all-item.
    """

    CATALOG = {("prop", "item-1"), ("prop", "pic-1")}

    def document(self, options, extra_segments=()):
        return {
            "start": "pick",
            "scenes": [{
                "id": "scene-1",
                "segments": [
                    {"id": "pick", "type": "choice", "options": options},
                    {"id": "end", "type": "ending"},
                    *extra_segments,
                ]}]}

    def option(self, **fields):
        return {"id": "opt", "next": "end", **fields}

    def assert_invalid(self, document, fragment):
        with self.assertRaises(ScriptValidationError) as caught:
            validate_script_document(document, "1", self.CATALOG)
        self.assertIn(fragment, str(caught.exception))

    def test_mixed_kinds_in_one_segment_are_valid(self):
        document = self.document([
            self.option(kind="item", itemId="item-1"),
            self.option(id="opt2", kind="text", pictureId="pic-1"),
            self.option(id="opt3", kind="text"),
        ])
        references = validate_script_document(document, "1", self.CATALOG)
        self.assertEqual(
            references, {("prop", "item-1"), ("prop", "pic-1")})

    def test_item_option_without_item_id_is_rejected(self):
        self.assert_invalid(
            self.document([self.option(kind="item")]), "no itemId")

    def test_item_option_with_a_picture_id_is_rejected(self):
        self.assert_invalid(
            self.document([self.option(
                kind="item", itemId="item-1", pictureId="pic-1")]),
            "carries a pictureId")

    def test_text_option_with_an_item_id_is_rejected(self):
        self.assert_invalid(
            self.document([self.option(kind="text", itemId="item-1")]),
            "carries an itemId")

    def test_option_without_a_kind_is_rejected(self):
        self.assert_invalid(
            self.document([self.option(itemId="item-1")]),
            "must declare kind")

    def test_seek_source_with_a_text_option_is_rejected(self):
        pick = {"id": "pick", "type": "choice", "recordAs": "symbol",
                "options": [
                    self.option(kind="item", itemId="item-1"),
                    self.option(id="opt2", kind="text")]}
        seek = {"id": "seek", "type": "seek",
                "fromRecord": "symbol", "next": "end"}
        document = {
            "start": "pick",
            "scenes": [{"id": "scene-1", "segments": [
                pick, seek, {"id": "end", "type": "ending"}]}]}
        self.assert_invalid(document, "not kind 'item'")
