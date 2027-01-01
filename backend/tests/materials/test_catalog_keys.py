"""US-088 T05: the catalog list's keys mode.

The A13 loading layer fetches exactly the keys a script's manifest
lists: ``GET /api/v1/catalog?keys=a,b,c`` returns those published
items in request order, each carrying its content version (the
serializer carries ``version`` in every mode — US-088 D12). A
requested key that does not resolve is a loud 400; unknown and
unpublished keys share that shape so drafts do not leak (D08).
Async client, like test_catalog_media: the catalog view is async
and reads prefetched relations.
"""
from django.test import AsyncClient, TransactionTestCase

from materials.models import CatalogItem


async def make_item(key, kind="prop", status="published", version=1):
    return await CatalogItem.objects.acreate(
        kind=kind, key=key, name=key, status=status, version=version)


class CatalogKeysApiTests(TransactionTestCase):
    async def get_catalog(self, query=""):
        return await AsyncClient().get(f"/api/v1/catalog{query}")

    async def results(self, query=""):
        response = await self.get_catalog(query)
        self.assertEqual(response.status_code, 200)
        return response.json()["results"]

    async def test_single_key_returns_the_item_with_its_version(self):
        await make_item("prop-cup", version=3)
        await make_item("prop-other")
        entries = await self.results("?keys=prop-cup")
        self.assertEqual([entry["key"] for entry in entries], ["prop-cup"])
        self.assertEqual(entries[0]["version"], 3)
        self.assertIn("data", entries[0])
        self.assertIn("media", entries[0])

    async def test_dialogue_item_is_returned_with_its_data(self):
        speaker = await make_item("character-buzto", kind="character")
        await CatalogItem.objects.acreate(
            kind="dialogue", key="dialogue-test-line",
            name="dialogue-test-line", status="published", version=1,
            data={"dialogue": {"speaker": str(speaker.id),
                               "text": "再聽一次。"}})
        entries = await self.results("?keys=dialogue-test-line")
        self.assertEqual(entries[0]["kind"], "dialogue")
        self.assertEqual(entries[0]["data"],
                         {"dialogue": {"speaker": str(speaker.id),
                                       "text": "再聽一次。"}})

    async def test_kind_filter_accepts_dialogue(self):
        await make_item("dialogue-one", kind="dialogue")
        await make_item("prop-other")
        entries = await self.results("?kind=dialogue")
        self.assertEqual([entry["key"] for entry in entries],
                         ["dialogue-one"])

    async def test_multiple_keys_follow_request_order(self):
        await make_item("prop-apple")
        await make_item("prop-zebra")
        entries = await self.results("?keys=prop-zebra,prop-apple")
        self.assertEqual([entry["key"] for entry in entries],
                         ["prop-zebra", "prop-apple"])

    async def test_repeated_keys_collapse_to_first_occurrence(self):
        await make_item("prop-apple")
        await make_item("prop-zebra")
        entries = await self.results("?keys=prop-zebra,prop-apple,prop-zebra")
        self.assertEqual([entry["key"] for entry in entries],
                         ["prop-zebra", "prop-apple"])

    async def test_unknown_key_is_a_400_naming_the_key(self):
        await make_item("prop-cup")
        response = await self.get_catalog("?keys=prop-cup,prop-ghost")
        self.assertEqual(response.status_code, 400)
        self.assertIn("prop-ghost", response.json()["error"])

    async def test_unpublished_key_shares_the_unknown_key_shape(self):
        await make_item("prop-draft", status="draft")
        response = await self.get_catalog("?keys=prop-draft")
        self.assertEqual(response.status_code, 400)
        self.assertIn("prop-draft", response.json()["error"])

    async def test_kind_and_keys_intersect(self):
        await make_item("prop-cup", kind="prop")
        await make_item("word-cup", kind="word")
        entries = await self.results("?kind=prop&keys=prop-cup")
        self.assertEqual([entry["key"] for entry in entries], ["prop-cup"])
        # A requested key the kind filter excludes does not resolve.
        response = await self.get_catalog("?kind=prop&keys=word-cup")
        self.assertEqual(response.status_code, 400)
        self.assertIn("word-cup", response.json()["error"])

    async def test_keys_parameter_without_keys_is_a_400(self):
        response = await self.get_catalog("?keys=")
        self.assertEqual(response.status_code, 400)
        response = await self.get_catalog("?keys=,%20")
        self.assertEqual(response.status_code, 400)

    async def test_full_list_carries_version_too(self):
        # US-088 D12: version is a fixed serializer field, not a
        # keys-mode extra — the full list gains exactly that field.
        await make_item("prop-cup", version=2)
        entries = await self.results()
        self.assertEqual(entries[0]["version"], 2)
