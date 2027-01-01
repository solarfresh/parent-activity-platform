"""US-107 T02: the word composition seed validator.

The validator guards the seed write path for word catalog items
(A20): data carries only the word sub-object, which carries exactly
symbols and pictureId; every symbol names one of the standard 37
glyphs once its tone mark is removed, and pictureId resolves within
the batch to a prop item — the item carrying the word's picture.
"""
from django.test import SimpleTestCase

from materials.utils.word_data import validate_word_data

CARD_ID = "11111111-1111-1111-1111-111111111111"
PROP_ID = "22222222-2222-2222-2222-222222222222"
CHARACTER_ID = "33333333-3333-3333-3333-333333333333"
WORD_ID = "44444444-4444-4444-4444-444444444444"


def anchor_card():
    return {"id": CARD_ID, "key": "prop-zhuyin-card-cup", "kind": "prop",
            "name": "杯子", "status": "published",
            "data": {"zhuyin": {"glyph": "ㄅ", "order": 1},
                     "anchorWord": "杯子"}}


def plain_prop():
    return {"id": PROP_ID, "key": "prop-cup", "kind": "prop",
            "name": "杯子", "status": "published", "data": {}}


def character():
    return {"id": CHARACTER_ID, "key": "character-buzto",
            "kind": "character", "name": "巴茲兔",
            "status": "published", "data": {}}


def word_item(word=None, **overrides):
    item = {"id": WORD_ID, "key": "word-bei", "kind": "word",
            "name": "杯", "status": "published",
            "data": {"word": word if word is not None else
                     {"symbols": ["ㄅ", "ㄟ"], "pictureId": PROP_ID}}}
    item.update(overrides)
    return item


class WordValidationTests(SimpleTestCase):
    def validate(self, items):
        validate_word_data(items)

    def problems(self, items):
        with self.assertRaises(ValueError) as caught:
            self.validate(items)
        return str(caught.exception)

    def test_valid_word_passes(self):
        self.validate([plain_prop(), word_item()])

    def test_picture_id_may_point_at_an_anchor_card(self):
        # An anchor card is a prop too; the check is about the kind,
        # not about which prop carries the picture.
        item = word_item({"symbols": ["ㄅ", "ㄟ"], "pictureId": CARD_ID})
        self.validate([anchor_card(), item])

    def test_toned_symbols_pass(self):
        item = word_item({"symbols": ["ㄊ", "ㄚˇ"], "pictureId": CARD_ID})
        self.validate([anchor_card(), item])

    def test_compound_symbol_entries_pass(self):
        # A medial-plus-final combination is a single entry
        # (word-bing's ㄧㄥ, word-hong's ㄨㄥˊ in the real seed).
        item = word_item({"symbols": ["ㄅ", "ㄧㄥ"],
                          "pictureId": PROP_ID})
        self.validate([plain_prop(), item])
        item = word_item({"symbols": ["ㄏ", "ㄨㄥˊ"],
                          "pictureId": PROP_ID})
        self.validate([plain_prop(), item])

    def test_batch_without_word_items_passes(self):
        self.validate([anchor_card(), plain_prop(), character()])

    def test_word_block_missing(self):
        message = self.problems([anchor_card(), word_item(data={})])
        self.assertIn("word-bei: word must be an object", message)

    def test_word_block_not_an_object(self):
        item = word_item(data={"word": "杯子"})
        message = self.problems([anchor_card(), item])
        self.assertIn("word-bei: word must be an object", message)

    def test_extra_field_inside_word(self):
        item = word_item({"symbols": ["ㄅ"], "pictureId": CARD_ID,
                          "reading": "ㄅㄟ"})
        message = self.problems([anchor_card(), item])
        self.assertIn("unsupported fields: reading", message)

    def test_extra_field_alongside_word(self):
        item = word_item()
        item["data"]["symbols"] = ["ㄅ"]
        message = self.problems([plain_prop(), item])
        self.assertIn("data has unsupported fields: symbols", message)

    def test_symbols_missing(self):
        item = word_item({"pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("symbols must be a non-empty list", message)

    def test_symbols_empty_list(self):
        item = word_item({"symbols": [], "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("symbols must be a non-empty list", message)

    def test_symbols_not_a_list(self):
        item = word_item({"symbols": "ㄅㄟ", "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("symbols must be a non-empty list", message)

    def test_symbol_empty_string(self):
        item = word_item({"symbols": ["ㄅ", ""], "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("entries must be non-empty strings", message)

    def test_symbol_not_a_string(self):
        item = word_item({"symbols": ["ㄅ", 7], "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("entries must be non-empty strings", message)

    def test_symbol_not_a_zhuyin_glyph(self):
        item = word_item({"symbols": ["ㄅ", "a"], "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("'a' is not made of standard zhuyin glyphs",
                      message)

    def test_symbol_tone_mark_alone(self):
        item = word_item({"symbols": ["ˇ"], "pictureId": CARD_ID})
        message = self.problems([anchor_card(), item])
        self.assertIn("is not made of standard zhuyin glyphs",
                      message)

    def test_picture_id_missing(self):
        item = word_item({"symbols": ["ㄅ"]})
        message = self.problems([anchor_card(), item])
        self.assertIn("pictureId must be a non-empty string", message)

    def test_picture_id_empty(self):
        item = word_item({"symbols": ["ㄅ"], "pictureId": ""})
        message = self.problems([anchor_card(), item])
        self.assertIn("pictureId must be a non-empty string", message)

    def test_picture_id_unknown(self):
        item = word_item({"symbols": ["ㄅ"],
                          "pictureId":
                          "99999999-9999-9999-9999-999999999999"})
        message = self.problems([anchor_card(), item])
        self.assertIn("references unknown catalog item id", message)

    def test_picture_id_points_at_character(self):
        item = word_item({"symbols": ["ㄅ"], "pictureId": CHARACTER_ID})
        message = self.problems([anchor_card(), character(), item])
        self.assertIn("must reference a prop item", message)

    def test_word_block_on_unknown_kind_is_left_to_the_kind_check(self):
        item = word_item(kind="planet")
        self.validate([anchor_card(), item])

    def test_word_block_on_non_word_item(self):
        item = plain_prop()
        item["data"] = {"word": {"symbols": ["ㄅ"],
                                 "pictureId": CARD_ID}}
        message = self.problems([anchor_card(), item])
        self.assertIn("data.word is only allowed on word items",
                      message)

    def test_problems_are_collected_together(self):
        item = word_item({"symbols": ["x"], "pictureId": "missing"})
        message = self.problems([anchor_card(), item])
        self.assertIn("'x' is not made of standard zhuyin glyphs",
                      message)
        self.assertIn("references unknown catalog item id", message)
