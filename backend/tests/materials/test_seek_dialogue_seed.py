"""Contrast tests for the seek-line migration (US-111 T01).

The 37 anchor cards' seek data used to carry the four seek lines
inline (reaction text plus recording keys on the two characters).
They now reference dialogue catalog items, one item per line, with
the recordings moved under the dialogue items as ``audio`` media.
These tests pin the migrated seed as a whole: counts, speakers,
texts, labels and files must all line up.
"""

import json
from pathlib import Path

from django.test import SimpleTestCase

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"

LINE_FIELDS = ("reaction", "intro", "found", "guide")


def load_seed():
    with open(DATA_DIR / "situations.json", encoding="utf-8") as handle:
        return json.load(handle)


def load_labels():
    with open(DATA_DIR / "media" / "labels.json", encoding="utf-8") as handle:
        return json.load(handle)


class SeekDialogueSeedTests(SimpleTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.catalog = load_seed()["catalog"]
        cls.by_key = {item["key"]: item for item in cls.catalog}
        cls.dialogue = [item for item in cls.catalog
                        if item["kind"] == "dialogue"]
        cls.cards = [item for item in cls.catalog
                     if "zhuyin" in (item.get("data") or {})]

    def test_dialogue_item_count_and_speakers(self):
        # Seek lines only; the S4 hint lines (US-112 T02) are pinned by
        # their own contrast test and carry no recordings yet.
        seek = [item for item in self.dialogue if "-seek-" in item["key"]]
        self.assertEqual(len(seek), 148)
        speakers = [item["data"]["dialogue"]["speaker"] for item in seek]
        self.assertEqual(speakers.count("character-mimi"), 111)
        self.assertEqual(speakers.count("character-buzto"), 37)

    def test_every_card_references_its_four_lines(self):
        self.assertEqual(len(self.cards), 37)
        for card in self.cards:
            seek = card["data"]["zhuyin"]["seek"]
            slug = card["key"].removeprefix("prop-zhuyin-card-")
            for field in LINE_FIELDS:
                speaker = "buzto" if field == "guide" else "mimi"
                expected = f"dialogue-{speaker}-seek-{slug}-{field}"
                self.assertEqual(seek[field], expected)
                item = self.by_key[expected]
                self.assertEqual(item["kind"], "dialogue")
                self.assertEqual(
                    item["data"]["dialogue"]["speaker"],
                    f"character-{speaker}")
            self.assertNotIn("reactionText", seek)
            self.assertIn("symbolAudio", seek)

    def test_labels_match_texts_and_files_exist(self):
        labels = load_labels()
        for item in self.dialogue:
            if "-seek-" not in item["key"]:
                continue
            text = item["data"]["dialogue"]["text"]
            self.assertEqual(labels[f"{item['key']}/audio"], text)
            media_file = DATA_DIR / "media" / item["key"] / "audio.mp3"
            self.assertTrue(media_file.is_file(), str(media_file))

    def test_old_recording_files_are_gone_from_characters(self):
        mimi_dir = DATA_DIR / "media" / "character-mimi"
        buzto_dir = DATA_DIR / "media" / "character-buzto"
        self.assertEqual(
            [name for name in (p.name for p in mimi_dir.iterdir())
             if "-seek-" in name and name.rsplit("-", 1)[-1]
             in ("reaction.mp3", "intro.mp3", "found.mp3")],
            [])
        self.assertEqual(
            [name for name in (p.name for p in buzto_dir.iterdir())
             if "-seek-" in name and name.endswith("tap-replay.mp3")],
            [])

    def test_anchor_words_live_in_data_anchor_word(self):
        # US-108 T01: the anchor word moved out of the seek block to
        # the item-level data.anchorWord field; only anchor cards carry it.
        for card in self.cards:
            self.assertNotIn("word", card["data"]["zhuyin"]["seek"])
            self.assertTrue(card["data"]["anchorWord"])
        self.assertEqual(self.by_key["prop-zhuyin-card-cup"]
                         ["data"]["anchorWord"], "杯子")
        self.assertEqual(self.by_key["prop-zhuyin-card-grandma"]
                         ["data"]["anchorWord"], "婆婆")
        for item in self.catalog:
            if item not in self.cards:
                self.assertNotIn("anchorWord", item.get("data") or {})

    def test_cup_lines_carry_the_decided_texts(self):
        expected = {
            "dialogue-mimi-seek-cup-reaction":
                "哇！杯子！這是我最喜歡的杯子！",
            "dialogue-mimi-seek-cup-intro":
                "我跟你說喔，ㄅ 就躲在這張卡裡面。你找得到它躲在哪裡嗎？",
            "dialogue-mimi-seek-cup-found": "找到啦！ㄅ，杯子的ㄅ！",
            "dialogue-buzto-seek-cup-guide": "點一點 ㄅ，還可以再聽一次喔。",
        }
        for key, text in expected.items():
            self.assertEqual(
                self.by_key[key]["data"]["dialogue"]["text"], text)
