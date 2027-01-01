"""US-110 T02: the dialogue seed validator and speaker resolution.

The validator guards the seed write path for dialogue catalog items
(A21): data.dialogue carries exactly speaker and text, the speaker is
a catalog key resolving within the batch to a character item, and an
item whose package carries an audio file must carry a media label
equal to the text. Speaker keys are resolved to item ids before the
items are written.
"""
from django.test import SimpleTestCase

from materials.utils.dialogue_data import (
    resolve_dialogue_speakers,
    validate_dialogue_data,
)

CHARACTER_ID = "11111111-1111-1111-1111-111111111111"
PROP_ID = "22222222-2222-2222-2222-222222222222"
LINE_ID = "33333333-3333-3333-3333-333333333333"
LINE_TEXT = "再聽一次。"


def character():
    return {"id": CHARACTER_ID, "key": "character-buzto",
            "kind": "character", "name": "巴茲兔",
            "status": "published", "data": {}}


def prop():
    return {"id": PROP_ID, "key": "prop-cup", "kind": "prop",
            "name": "杯子", "status": "published", "data": {}}


def line(dialogue=None, **overrides):
    item = {"id": LINE_ID, "key": "dialogue-line-1", "kind": "dialogue",
            "name": "台詞一", "status": "published",
            "data": {"dialogue": dialogue if dialogue is not None else
                     {"speaker": "character-buzto", "text": LINE_TEXT}}}
    item.update(overrides)
    return item


class DialogueValidationTests(SimpleTestCase):
    def validate(self, items, labels=None, files=None):
        validate_dialogue_data(items, labels or {}, files or set())

    def problems(self, items, labels=None, files=None):
        with self.assertRaises(ValueError) as caught:
            self.validate(items, labels, files)
        return str(caught.exception)

    def test_valid_item_with_matching_audio_label_passes(self):
        self.validate(
            [character(), line()],
            labels={"dialogue-line-1/audio": LINE_TEXT},
            files={"dialogue-line-1/audio"})

    def test_batch_without_dialogue_items_passes(self):
        self.validate([character(), prop()])

    def test_item_without_audio_passes_without_a_label(self):
        self.validate([character(), line()])

    def test_missing_dialogue_object_fails(self):
        message = self.problems([character(), line(data={})])
        self.assertIn("dialogue-line-1", message)
        self.assertIn("dialogue", message)

    def test_dialogue_not_an_object_fails(self):
        message = self.problems([character(), line(dialogue="再聽一次")])
        self.assertIn("dialogue-line-1", message)

    def test_unsupported_field_fails(self):
        bad = line({"speaker": "character-buzto", "text": LINE_TEXT,
                    "subject": "注音"})
        message = self.problems([character(), bad])
        self.assertIn("subject", message)

    def test_empty_text_fails(self):
        bad = line({"speaker": "character-buzto", "text": ""})
        self.assertIn("text", self.problems([character(), bad]))

    def test_non_string_text_fails(self):
        bad = line({"speaker": "character-buzto", "text": 42})
        self.assertIn("text", self.problems([character(), bad]))

    def test_empty_speaker_fails(self):
        bad = line({"speaker": "", "text": LINE_TEXT})
        self.assertIn("speaker", self.problems([character(), bad]))

    def test_unknown_speaker_key_fails(self):
        bad = line({"speaker": "character-nobody", "text": LINE_TEXT})
        message = self.problems([character(), bad])
        self.assertIn("character-nobody", message)

    def test_speaker_must_be_a_character(self):
        bad = line({"speaker": "prop-cup", "text": LINE_TEXT})
        message = self.problems([character(), prop(), bad])
        self.assertIn("character", message)

    def test_audio_file_without_label_fails(self):
        message = self.problems(
            [character(), line()], files={"dialogue-line-1/audio"})
        self.assertIn("label", message)

    def test_label_mismatch_fails(self):
        message = self.problems(
            [character(), line()],
            labels={"dialogue-line-1/audio": "聽一次。"},
            files={"dialogue-line-1/audio"})
        self.assertIn("dialogue-line-1", message)

    def test_problems_are_reported_together(self):
        bad_text = line({"speaker": "character-buzto", "text": ""},
                        key="dialogue-line-1")
        bad_speaker = line({"speaker": "character-nobody",
                            "text": LINE_TEXT},
                           key="dialogue-line-2",
                           id="44444444-4444-4444-4444-444444444444")
        message = self.problems([character(), bad_text, bad_speaker])
        self.assertIn("dialogue-line-1", message)
        self.assertIn("dialogue-line-2", message)


class ResolveDialogueSpeakersTests(SimpleTestCase):
    def test_speaker_key_is_rewritten_to_the_item_id(self):
        items = [character(), line()]
        resolve_dialogue_speakers(items)
        self.assertEqual(
            items[1]["data"]["dialogue"]["speaker"], CHARACTER_ID)

    def test_other_items_are_untouched(self):
        items = [character(), prop(), line()]
        resolve_dialogue_speakers(items)
        self.assertEqual(items[0], character())
        self.assertEqual(items[1], prop())

    def test_unresolvable_speaker_raises(self):
        items = [line({"speaker": "character-nobody", "text": LINE_TEXT})]
        with self.assertRaises(ValueError):
            resolve_dialogue_speakers(items)
