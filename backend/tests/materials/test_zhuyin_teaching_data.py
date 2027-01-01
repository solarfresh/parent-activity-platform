"""US-087 T01: zhuyin teaching data in the seed catalog.

The 37 symbols' teaching data moved from the former frontend
constant into each anchor card item's ``data["zhuyin"]``
(tracker D01/D05; the constant was removed in T03). The seed import validates the whole section
before writing (materials.utils.zhuyin_teaching_data): the full
37-glyph set, order as a permutation of 1..37, similarity groups
referencing existing glyphs symmetrically, and complete seek data.
A bad batch fails the import and writes nothing.
"""

import copy
import json
import tempfile
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import AsyncClient, SimpleTestCase, TestCase
from django.test import TransactionTestCase

from materials.models import CatalogItem
from materials.utils.zhuyin_teaching_data import (
    STANDARD_GLYPHS,
    validate_zhuyin_teaching_data,
)

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"

CUP = "prop-zhuyin-card-cup"
DOOR = "prop-zhuyin-card-door"
GRANDMA = "prop-zhuyin-card-grandma"
EARS = "prop-zhuyin-card-ears"

EXPECTED_CUP_ZHUYIN = {
    "glyph": "ㄅ",
    "order": 1,
    "shapeSimilar": ["ㄉ"],
    "soundSimilar": [],
    "seek": {
        "hotspot": {"x": 64, "y": 37, "w": 26, "h": 34},
        "reveal": {"x": 77, "y": 52},
        "revealScaleX": 1.19,
        "revealScaleY": 1.57,
        "reaction": "dialogue-mimi-seek-cup-reaction",
        "intro": "dialogue-mimi-seek-cup-intro",
        "found": "dialogue-mimi-seek-cup-found",
        "guide": "dialogue-buzto-seek-cup-guide",
        "symbolAudio": "mimi-zhuyin-symbol-b",
    },
    "hint": "dialogue-mimi-hint-cup",
}


def load_seed():
    return json.loads(
        (DATA_DIR / "situations.json").read_text(encoding="utf-8"))


def card(catalog, key):
    return next(item for item in catalog if item["key"] == key)


def zhuyin(catalog, key):
    return card(catalog, key)["data"]["zhuyin"]


class ZhuyinValidatorTests(SimpleTestCase):
    def catalog(self):
        return copy.deepcopy(load_seed()["catalog"])

    def test_real_seed_passes(self):
        validate_zhuyin_teaching_data(self.catalog())

    def test_batch_without_zhuyin_data_passes(self):
        validate_zhuyin_teaching_data([])
        validate_zhuyin_teaching_data(
            [{"key": "prop-plain", "data": {}}])

    def test_missing_glyph_fails_and_names_it(self):
        catalog = self.catalog()
        card(catalog, DOOR)["data"] = {}
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("missing glyphs: ㄇ", str(caught.exception))

    def test_seek_line_unknown_reference_fails(self):
        catalog = self.catalog()
        card(catalog, CUP)["data"]["zhuyin"]["seek"]["found"] = \
            "dialogue-mimi-seek-cup-foun"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("found", message)

    def test_seek_line_wrong_kind_fails(self):
        catalog = self.catalog()
        card(catalog, CUP)["data"]["zhuyin"]["seek"]["intro"] = \
            "character-mimi"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("intro", message)

    def test_seek_line_wrong_speaker_fails(self):
        catalog = self.catalog()
        card(catalog, CUP)["data"]["zhuyin"]["seek"]["guide"] = \
            "dialogue-mimi-seek-cup-reaction"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("guide", message)

        catalog = self.catalog()
        card(catalog, CUP)["data"]["zhuyin"]["seek"]["reaction"] = \
            "dialogue-buzto-seek-cup-guide"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("reaction", message)

    def test_hint_unknown_reference_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["hint"] = "dialogue-mimi-hint-cpu"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("hint", message)

    def test_hint_wrong_kind_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["hint"] = "character-mimi"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("hint", message)

    def test_hint_wrong_speaker_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["hint"] = "dialogue-buzto-seek-cup-guide"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("hint", message)

    def test_hint_empty_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["hint"] = ""
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("hint", message)

    def test_hint_absent_passes(self):
        catalog = self.catalog()
        for item in catalog:
            data = item.get("data") or {}
            if "zhuyin" in data:
                data["zhuyin"].pop("hint", None)
        validate_zhuyin_teaching_data(catalog)

    def test_duplicate_glyph_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, DOOR)["glyph"] = "ㄅ"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("duplicate zhuyin.glyph 'ㄅ'", str(caught.exception))

    def test_order_duplicate_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, DOOR)["order"] = 1
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("zhuyin.order 1 is also used by",
                      str(caught.exception))

    def test_order_gap_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, EARS)["order"] = 99
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("permutation of 1..37", str(caught.exception))

    def test_unknown_similarity_glyph_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["shapeSimilar"] = ["ㄉ", "X"]
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("unknown glyph 'X'", str(caught.exception))

    def test_asymmetric_similarity_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, GRANDMA)["shapeSimilar"] = ["ㄅ"]
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn("lists ㄅ", message)
        self.assertIn("does not list ㄆ back", message)

    def test_seek_missing_hotspot_names_key_and_field(self):
        catalog = self.catalog()
        del zhuyin(catalog, CUP)["seek"]["hotspot"]
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("hotspot", message)

    def test_missing_anchor_word_fails(self):
        catalog = self.catalog()
        del card(catalog, CUP)["data"]["anchorWord"]
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn(CUP, message)
        self.assertIn("anchorWord", message)

    def test_anchor_word_on_non_anchor_item_fails(self):
        catalog = self.catalog()
        card(catalog, "character-mimi")["data"]["anchorWord"] = "杯子"
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn("character-mimi", message)
        self.assertIn("anchorWord", message)

    def test_empty_anchor_word_fails(self):
        catalog = self.catalog()
        card(catalog, CUP)["data"]["anchorWord"] = ""
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("anchorWord", str(caught.exception))

    def test_empty_seek_line_key_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["seek"]["reaction"] = ""
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("reaction", str(caught.exception))

    def test_hotspot_zero_width_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["seek"]["hotspot"]["w"] = 0
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("hotspot.w", str(caught.exception))

    def test_empty_audio_key_fails(self):
        catalog = self.catalog()
        zhuyin(catalog, CUP)["seek"]["symbolAudio"] = ""
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        self.assertIn("symbolAudio", str(caught.exception))

    def test_problems_are_collected_not_first_only(self):
        catalog = self.catalog()
        card(catalog, DOOR)["data"] = {}
        zhuyin(catalog, CUP)["seek"]["reaction"] = ""
        with self.assertRaises(ValueError) as caught:
            validate_zhuyin_teaching_data(catalog)
        message = str(caught.exception)
        self.assertIn("missing glyphs: ㄇ", message)
        self.assertIn("reaction", message)


class ZhuyinSeedImportTests(TestCase):
    def import_data(self, data):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "seed.json"
            path.write_text(json.dumps(data, ensure_ascii=False),
                            encoding="utf-8")
            call_command("import_situations", path=str(path))

    def import_full(self):
        # Situations reference locations, so the full seed import is
        # the same command sequence the seed package documents.
        call_command("import_locations")
        call_command("import_events")
        call_command("import_situations")

    def card_versions(self):
        return {
            item.key: item.version
            for item in CatalogItem.objects.filter(
                key__startswith="prop-zhuyin-card-")
        }

    def test_import_populates_all_37_cards(self):
        self.import_full()
        cards = CatalogItem.objects.filter(
            key__startswith="prop-zhuyin-card-")
        self.assertEqual(cards.count(), 37)
        by_glyph = {}
        for item in cards:
            zhuyin_data = item.data["zhuyin"]
            by_glyph[zhuyin_data["glyph"]] = zhuyin_data
        self.assertEqual(set(by_glyph), set(STANDARD_GLYPHS))
        for index, glyph in enumerate(STANDARD_GLYPHS):
            self.assertEqual(by_glyph[glyph]["order"], index + 1)
        cup = CatalogItem.objects.get(key=CUP)
        self.assertEqual(cup.data["zhuyin"], EXPECTED_CUP_ZHUYIN)

    def test_missing_glyph_import_fails_and_writes_nothing(self):
        data = load_seed()
        card(data["catalog"], DOOR)["data"] = {}
        with self.assertRaises(CommandError) as caught:
            self.import_data(data)
        self.assertIn("ㄇ", str(caught.exception))
        self.assertEqual(CatalogItem.objects.count(), 0)

    def test_reimport_unchanged_keeps_versions_then_change_bumps_one(self):
        self.import_full()
        before = self.card_versions()
        self.assertEqual(len(before), 37)
        call_command("import_situations")
        self.assertEqual(self.card_versions(), before)

        data = load_seed()
        zhuyin(data["catalog"], CUP)["seek"]["hotspot"]["x"] = 65
        self.import_data(data)
        after = self.card_versions()
        self.assertEqual(after[CUP], before[CUP] + 1)
        self.assertEqual(after[DOOR], before[DOOR])


class ZhuyinCatalogApiTests(TransactionTestCase):
    async def test_keys_mode_returns_zhuyin_data(self):
        await CatalogItem.objects.acreate(
            kind="prop", key=CUP, name="注音卡-杯子", status="published",
            version=1,
            data={"zhuyin": {"glyph": "ㄅ", "order": 1,
                             "shapeSimilar": ["ㄉ"], "soundSimilar": [],
                             "seek": {"word": "杯子"}}})
        response = await AsyncClient().get(
            f"/api/v1/catalog?keys={CUP}")
        self.assertEqual(response.status_code, 200)
        entries = response.json()["results"]
        self.assertEqual([entry["key"] for entry in entries], [CUP])
        self.assertEqual(entries[0]["data"]["zhuyin"]["glyph"], "ㄅ")
        self.assertEqual(entries[0]["data"]["zhuyin"]["order"], 1)
