"""Association records in script documents (A20-3 / US-109 T01).

The shape under test is the first real case, the house blueprint
of 《波波來了》 segment two: a record hanging on the house prop,
its mapping table naming which block goes into which slot in
which order — ten slots, the roof tip last. Unit tests call the
shared script validator directly; the import tests mutate the
real seed the same way and check the write path end to end,
including the reference manifest.

Storage (US-109 T05): the written document's associations are
split into LearningSituationAssociationMapping rows — the stored
script carries no associations — and the script response
assembles them back, so the wire shape is the document the
writer sent. The storage tests below pin that round trip and
the table's own constraints.
"""

import json
import tempfile
import uuid
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, TestCase

from materials.models import (
    CatalogItem, LearningSituation, LearningSituationAssociationMapping,
    Location)
from materials.script_validation import (
    ScriptValidationError, validate_script_document)
from materials.serializers import LearningSituationWriteSerializer

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"

HOUSE_ID = "house-prop-id"
BLOCK_IDS = [f"block-{n}" for n in range(1, 11)]
SLOTS = [f"wall-{n}" for n in range(1, 10)] + ["roof-tip"]
CATALOG_KEYS = {("prop", HOUSE_ID)} | {("prop", b) for b in BLOCK_IDS}


def blueprint_mapping():
    return [
        {"slot": slot, "propId": block, "order": order}
        for order, (slot, block) in enumerate(
            zip(SLOTS, BLOCK_IDS), start=1)
    ]


def document(associations="blueprint"):
    doc = {
        "id": "bobo-house",
        "title": "波波來了（fixture）",
        "start": "end",
        "words": {},
        "scenes": [{"id": "classroom", "segments": [
            {"id": "end", "type": "ending", "speaker": "", "text": ""},
        ]}],
    }
    if associations == "blueprint":
        doc["associations"] = {HOUSE_ID: {"mapping": blueprint_mapping()}}
    elif associations is not None:
        doc["associations"] = associations
    return doc


class AssociationValidationTests(SimpleTestCase):
    def validate(self, doc, keys=CATALOG_KEYS):
        return validate_script_document(doc, "1", keys)

    def problems(self, doc, keys=CATALOG_KEYS):
        with self.assertRaises(ScriptValidationError) as caught:
            self.validate(doc, keys)
        return str(caught.exception)

    def test_blueprint_record_passes_and_references_every_prop(self):
        references = self.validate(document())
        self.assertIn(("prop", HOUSE_ID), references)
        for block in BLOCK_IDS:
            self.assertIn(("prop", block), references)

    def test_document_without_associations_is_untouched(self):
        self.validate(document(associations=None))

    def test_unknown_main_item_is_a_reference_problem(self):
        message = self.problems(document(), keys=set())
        self.assertIn(HOUSE_ID, message)

    def test_unknown_mapped_prop_is_a_reference_problem(self):
        mapping = blueprint_mapping()
        mapping[3]["propId"] = "block-ghost"
        message = self.problems(
            document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("block-ghost", message)

    def test_associations_must_be_an_object(self):
        message = self.problems(document(associations=[1, 2]))
        self.assertIn("associations must be an object", message)

    def test_record_must_be_an_object(self):
        message = self.problems(document({HOUSE_ID: [1]}))
        self.assertIn("must be an object", message)

    def test_record_must_carry_a_mapping_list(self):
        message = self.problems(document({HOUSE_ID: {}}))
        self.assertIn("mapping list", message)
        message = self.problems(document({HOUSE_ID: {"mapping": {}}}))
        self.assertIn("mapping list", message)

    def test_entry_must_be_an_object(self):
        message = self.problems(
            document({HOUSE_ID: {"mapping": ["wall-1"]}}))
        self.assertIn("entries must be objects", message)

    def test_entry_missing_slot_is_rejected(self):
        mapping = blueprint_mapping()
        del mapping[0]["slot"]
        message = self.problems(document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("missing a slot key", message)

    def test_repeated_slot_is_rejected(self):
        mapping = blueprint_mapping()
        mapping[1]["slot"] = mapping[0]["slot"]
        message = self.problems(document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("slot is repeated", message)

    def test_entry_missing_prop_id_is_rejected(self):
        mapping = blueprint_mapping()
        del mapping[2]["propId"]
        message = self.problems(document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("missing a propId", message)

    def test_repeated_order_is_rejected(self):
        mapping = blueprint_mapping()
        mapping[4]["order"] = mapping[3]["order"]
        message = self.problems(document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("order is repeated", message)

    def test_order_must_be_a_positive_integer(self):
        for bad in (0, -1, 1.5, "3", True, None):
            mapping = blueprint_mapping()
            mapping[0]["order"] = bad
            message = self.problems(
                document({HOUSE_ID: {"mapping": mapping}}))
            self.assertIn("positive integer", message, f"order={bad!r}")

    def test_problems_are_collected_together(self):
        mapping = blueprint_mapping()
        mapping[0]["slot"] = mapping[1]["slot"]
        mapping[2]["order"] = 0
        message = self.problems(document({HOUSE_ID: {"mapping": mapping}}))
        self.assertIn("slot is repeated", message)
        self.assertIn("positive integer", message)


def load_seed():
    return json.loads(
        (DATA_DIR / "situations.json").read_text(encoding="utf-8"))


class AssociationSeedImportTests(TestCase):
    """The real seed plus a blueprint-shaped record on one script,
    imported whole: the record validates against the real catalog
    and its props join the situation's reference manifest."""

    def setUp(self):
        call_command("import_locations")
        call_command("import_events")

    def import_data(self, data):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "seed.json"
            path.write_text(json.dumps(data, ensure_ascii=False),
                            encoding="utf-8")
            call_command("import_situations", path=str(path))

    def seed_with_blueprint(self):
        data = load_seed()
        by_key = {item["key"]: item for item in data["catalog"]}
        member_keys = [
            "prop-egg-tart", "prop-panna-cotta", "prop-oven",
            "prop-fridge", "prop-plate", "prop-strawberry-sauce",
            "prop-caramel-sauce", "prop-barley-tea", "prop-black-tea",
            "prop-mixing-bowl",
        ]
        main_key = "prop-rabbit"
        mapping = [
            {"slot": slot, "propId": by_key[key]["id"], "order": order}
            for order, (slot, key) in enumerate(
                zip(SLOTS, member_keys), start=1)
        ]
        situation = next(
            s for s in data["situations"]
            if s["script"]["title"] == "大樹下聽音找卡")
        situation["script"]["associations"] = {
            by_key[main_key]["id"]: {"mapping": mapping}}
        return data, main_key, member_keys

    def test_blueprint_record_imports_and_joins_the_manifest(self):
        data, main_key, member_keys = self.seed_with_blueprint()
        self.import_data(data)
        situation = LearningSituation.objects.get(title="大樹下聽音找卡")
        response = self.client.get(f"/api/v1/situations/{situation.id}")
        self.assertEqual(response.status_code, 200)
        manifest_keys = {
            entry["key"] for entry in response.json()["manifest"]["catalog"]}
        self.assertIn(main_key, manifest_keys)
        for key in member_keys:
            self.assertIn(key, manifest_keys)
        # Storage (T05): the record lives in mapping rows, the stored
        # document carries no associations, and the response assembles
        # the record back exactly as written.
        self.assertNotIn("associations", situation.script)
        rows = list(situation.association_mappings.all())
        self.assertEqual(len(rows), 10)
        self.assertEqual(rows[0].slot, "wall-1")
        self.assertEqual(rows[-1].slot, "roof-tip")
        written = next(
            s["script"]["associations"] for s in data["situations"]
            if s["script"]["title"] == "大樹下聽音找卡")
        self.assertEqual(response.json()["associations"], written)

    def test_unknown_mapped_prop_fails_without_writing(self):
        data, _main_key, _member_keys = self.seed_with_blueprint()
        situation = next(
            s for s in data["situations"]
            if s["script"]["title"] == "大樹下聽音找卡")
        record = next(iter(
            situation["script"]["associations"].values()))
        record["mapping"][0]["propId"] = (
            "99999999-9999-4999-8999-999999999999")
        with self.assertRaises(CommandError):
            self.import_data(data)
        self.assertEqual(LearningSituation.objects.count(), 0)
        self.assertEqual(
            LearningSituationAssociationMapping.objects.count(), 0)


class AssociationStorageTests(AssociationSeedImportTests):
    """Rewrite behaviour of the ER-table storage (US-109 T05): the
    submitted document is the input truth for the rows."""

    # The parent class's two tests run under their own class; here
    # only the storage cases below run.
    test_blueprint_record_imports_and_joins_the_manifest = None
    test_unknown_mapped_prop_fails_without_writing = None

    def rows(self):
        situation = LearningSituation.objects.get(title="大樹下聽音找卡")
        return situation, list(situation.association_mappings.all())

    def test_rewrite_with_a_changed_table_replaces_the_rows(self):
        data, _main_key, _member_keys = self.seed_with_blueprint()
        self.import_data(data)
        situation = next(
            s for s in data["situations"]
            if s["script"]["title"] == "大樹下聽音找卡")
        record = next(iter(
            situation["script"]["associations"].values()))
        record["mapping"] = record["mapping"][:9]
        self.import_data(data)
        _situation, rows = self.rows()
        self.assertEqual(len(rows), 9)
        self.assertEqual(rows[-1].slot, "wall-9")

    def test_rewrite_without_associations_clears_the_rows(self):
        data, _main_key, _member_keys = self.seed_with_blueprint()
        self.import_data(data)
        situation = next(
            s for s in data["situations"]
            if s["script"]["title"] == "大樹下聽音找卡")
        del situation["script"]["associations"]
        self.import_data(data)
        stored, rows = self.rows()
        self.assertEqual(rows, [])
        response = self.client.get(f"/api/v1/situations/{stored.id}")
        self.assertNotIn("associations", response.json())

    def test_patch_without_a_script_leaves_the_rows_alone(self):
        data, _main_key, _member_keys = self.seed_with_blueprint()
        self.import_data(data)
        situation, _rows = self.rows()
        serializer = LearningSituationWriteSerializer(
            instance=situation, data={"title": "大樹下聽音找卡・改"},
            partial=True)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        rows = list(LearningSituation.objects.get(
            id=situation.id).association_mappings.all())
        self.assertEqual(len(rows), 10)


class AssociationMappingModelTests(TestCase):
    """The table's own guarantees (US-109 T05): identity by the two
    unique keys, member reuse allowed, PROTECT on the props,
    CASCADE with the situation."""

    def setUp(self):
        location = Location.objects.create(
            name="學校", world_id=uuid.uuid4())
        self.situation = LearningSituation.objects.create(
            name="蓋房子", title="波波來了", location=location,
            format_version="1", script={})
        self.house = CatalogItem.objects.create(
            key="prop-house-x", kind="prop", name="房子")
        self.block = CatalogItem.objects.create(
            key="prop-block-x", kind="prop", name="積木")
        self.block2 = CatalogItem.objects.create(
            key="prop-block-y", kind="prop", name="積木二")

    def row(self, slot="wall-1", order=1, member=None):
        return LearningSituationAssociationMapping.objects.create(
            situation=self.situation, main_catalog_item=self.house,
            slot=slot, member_catalog_item=member or self.block,
            sort_order=order)

    def test_duplicate_slot_is_rejected(self):
        self.row()
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.row(order=2)

    def test_duplicate_order_is_rejected(self):
        self.row()
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.row(slot="wall-2")

    def test_the_same_member_may_fill_several_slots(self):
        self.row()
        self.row(slot="wall-2", order=2)
        self.assertEqual(
            LearningSituationAssociationMapping.objects.count(), 2)

    def test_a_referenced_prop_cannot_be_deleted(self):
        self.row()
        with self.assertRaises(Exception):
            self.house.delete()
        with self.assertRaises(Exception):
            self.block.delete()

    def test_deleting_the_situation_cascades(self):
        self.row()
        self.row(slot="wall-2", order=2, member=self.block2)
        self.situation.delete()
        self.assertEqual(
            LearningSituationAssociationMapping.objects.count(), 0)
