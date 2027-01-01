"""Prop proportion data validation (A20 / US-109 T02).

``baseHeight`` is the prop's height in world units (absolute;
Buzto's standing head height anchors the unit at 100). It is
optional — most props are sized by their scene layer — but when
present it must be a positive number, and only prop items may
carry it. The seed contrast test pins the real seed: no item
carries the field yet (the first carriers are the 《波波來了》
blocks, not yet in the seed), so the validator passes it whole.
"""

import json
from pathlib import Path

from django.test import SimpleTestCase

from materials.utils.prop_data import validate_prop_data

DATA_DIR = Path(__file__).resolve().parents[2] / "materials" / "data"


def prop(key="prop-block", data=None, kind="prop"):
    return {"id": f"id-{key}", "key": key, "kind": kind,
            "name": key, "status": "published", "data": data or {}}


class PropDataValidationTests(SimpleTestCase):
    def problems(self, items):
        with self.assertRaises(ValueError) as caught:
            validate_prop_data(items)
        return str(caught.exception)

    def test_integer_and_fractional_heights_pass(self):
        validate_prop_data([prop(data={"baseHeight": 42})])
        validate_prop_data([prop(data={"baseHeight": 12.5})])

    def test_absent_field_and_empty_batch_pass(self):
        validate_prop_data([prop(), prop(key="prop-house")])
        validate_prop_data([])

    def test_non_positive_or_non_number_heights_are_rejected(self):
        for bad in (0, -3, "42", True, None, [42]):
            message = self.problems([prop(data={"baseHeight": bad})])
            self.assertIn("baseHeight", message, f"value={bad!r}")
            self.assertIn("positive number", message, f"value={bad!r}")

    def test_other_known_kinds_may_not_carry_base_height(self):
        message = self.problems(
            [prop(key="character-buzto", kind="character",
                  data={"baseHeight": 100})])
        self.assertIn("belongs to prop items", message)

    def test_unknown_kind_is_left_to_the_kind_check(self):
        # An unknown kind must surface as the serializer's kind
        # error, not as a prop-data problem.
        validate_prop_data(
            [prop(key="item-x", kind="planet", data={"baseHeight": 1})])

    def test_problems_are_collected_together(self):
        message = self.problems([
            prop(key="prop-a", data={"baseHeight": 0}),
            prop(key="word-x", kind="word", data={"baseHeight": 3}),
        ])
        self.assertIn("prop-a", message)
        self.assertIn("word-x", message)


class PropDataSeedContrastTests(SimpleTestCase):
    def test_real_seed_passes(self):
        data = json.loads(
            (DATA_DIR / "situations.json").read_text(encoding="utf-8"))
        validate_prop_data(data["catalog"])

    def test_real_seed_with_a_block_height_passes(self):
        data = json.loads(
            (DATA_DIR / "situations.json").read_text(encoding="utf-8"))
        block = next(item for item in data["catalog"]
                     if item["key"] == "prop-ball")
        block["data"] = {"baseHeight": 18}
        validate_prop_data(data["catalog"])
