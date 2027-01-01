"""US-110 T03: loading-side coverage for dialogue items, as pinned
by the A13 inventory.

The inventory (2027-01-01) found that no script-document position
references dialogue items yet: the fields that will carry dialogue
keys — ``data.zhuyin.seek`` (US-111) and ``data.zhuyin.hint``
(US-112) — do not exist yet, and a dialogue item's only cross-item
reference today is its own ``speaker``, checked in the seed batch
and stored as an id by US-110 T02. What the loading layer must
already guarantee for dialogue is therefore the catalog surface
itself: a published dialogue item is fetchable by key through the
A13 keys mode, a missing or unpublished dialogue key is the same
loud 400 as any other kind, and dialogue items stay in their own
kind — a dialogue id used where a character reference belongs is
an unknown *character*, not a silent cross-kind match.

When US-111 / US-112 land their dialogue-key fields, the seed
validators that own those fields must check the keys exist; the
script-side pins below then gain a real dialogue position and
must be extended with it.
"""
from django.test import AsyncClient, TestCase, TransactionTestCase

from materials.models import CatalogItem
from materials.script_validation import (
    ScriptValidationError, extract_references, validate_script_document)


async def make_item(key, kind="prop", status="published", **kwargs):
    return await CatalogItem.objects.acreate(
        kind=kind, key=key, name=key, status=status, **kwargs)


class DialogueCatalogLoadingTests(TransactionTestCase):
    """The A13 keys mode is how the loading layer fetches exactly
    what a script (or, later, the dialogue module) asks for; the
    generic prop pins live in test_catalog_keys, these pin the
    dialogue kind specifically."""

    async def get_catalog(self, query=""):
        return await AsyncClient().get(f"/api/v1/catalog{query}")

    async def test_unknown_dialogue_key_is_a_400_naming_the_key(self):
        speaker = await make_item("character-buzto", kind="character")
        await make_item(
            "dialogue-known", kind="dialogue",
            data={"dialogue": {"speaker": str(speaker.id),
                               "text": "再聽一次。"}})
        response = await self.get_catalog(
            "?keys=dialogue-known,dialogue-ghost")
        self.assertEqual(response.status_code, 400)
        self.assertIn("dialogue-ghost", response.json()["error"])

    async def test_unpublished_dialogue_key_shares_the_unknown_shape(self):
        await make_item("dialogue-draft", kind="dialogue",
                        status="draft", data={"dialogue": {
                            "speaker": "x", "text": "還沒好。"}})
        response = await self.get_catalog("?keys=dialogue-draft")
        self.assertEqual(response.status_code, 400)
        self.assertIn("dialogue-draft", response.json()["error"])


class DialogueScriptReferenceTests(TestCase):
    """Script documents carry no dialogue reference position yet
    (see the module docstring): extraction invents none, and kind
    separation holds — dialogue ids do not satisfy other kinds'
    reference positions."""

    CATALOG = {("character", "character-1"), ("dialogue", "line-1")}

    def document(self, speaker):
        return {
            "start": "line",
            "scenes": [{
                "id": "scene-1",
                "segments": [
                    {"id": "line", "type": "line", "speaker": speaker,
                     "next": "end"},
                    {"id": "end", "type": "ending"},
                ]}]}

    def test_dialogue_id_does_not_satisfy_a_character_position(self):
        with self.assertRaises(ScriptValidationError) as caught:
            validate_script_document(
                self.document("line-1"), "1", self.CATALOG)
        self.assertIn("references unknown character catalog id: line-1",
                      str(caught.exception))

    def test_reference_set_holds_no_dialogue_pair_for_a_plain_document(self):
        references = validate_script_document(
            self.document("character-1"), "1", self.CATALOG)
        self.assertEqual(references, {("character", "character-1")})
        self.assertEqual(
            extract_references(self.document("character-1")),
            references)
