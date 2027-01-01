"""Contrast tests for the word items in the real seed (US-107 T01/T02).

The 10 word items carry their composition under data.word
{symbols, pictureId} since T01; T02's validator must accept the real
seed as-is. Each pictureId lands on a story prop — the picture the
word is practiced with in the egg-tart episode — not on a zhuyin
anchor card (tracker D03).
"""

import json
from pathlib import Path

from django.test import SimpleTestCase

from materials.utils.word_data import validate_word_data

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"

EXPECTED_WORDS = {
    "word-ma": (["ㄇ", "ㄚ"], "prop-rabbit"),
    "word-ta": (["ㄊ", "ㄚˇ"], "prop-egg-tart"),
    "word-tang": (["ㄊ", "ㄤˊ"], "prop-caramel-sauce"),
    "word-nai": (["ㄋ", "ㄞˇ"], "prop-panna-cotta"),
    "word-kao": (["ㄎ", "ㄠˇ"], "prop-oven"),
    "word-bing": (["ㄅ", "ㄧㄥ"], "prop-fridge"),
    "word-mei": (["ㄇ", "ㄟˊ"], "prop-strawberry-sauce"),
    "word-bai": (["ㄅ", "ㄞˇ"], "prop-plate"),
    "word-mai": (["ㄇ", "ㄞˋ"], "prop-barley-tea"),
    "word-hong": (["ㄏ", "ㄨㄥˊ"], "prop-black-tea"),
}


class WordSeedTests(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        with open(DATA_DIR / "situations.json", encoding="utf-8") as f:
            seed = json.load(f)
        cls.catalog = seed["catalog"]
        cls.by_id = {item["id"]: item for item in cls.catalog}
        cls.words = {item["key"]: item for item in cls.catalog
                     if item["kind"] == "word"}

    def test_seed_passes_the_validator(self):
        validate_word_data(self.catalog)

    def test_word_item_count(self):
        self.assertEqual(len(self.words), 10)

    def test_every_word_matches_the_expected_composition(self):
        self.assertEqual(set(self.words), set(EXPECTED_WORDS))
        for key, (symbols, card_key) in EXPECTED_WORDS.items():
            with self.subTest(word=key):
                data = self.words[key]["data"]
                self.assertEqual(set(data), {"word"})
                self.assertEqual(data["word"]["symbols"], symbols)
                target = self.by_id[data["word"]["pictureId"]]
                self.assertEqual(target["key"], card_key)
