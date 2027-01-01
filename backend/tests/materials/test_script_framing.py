"""Scene framing scale in script documents (A20 / US-109 T02).

A scene may carry ``framingScale`` — the multiplier converting
world-unit sizes into stage-relative presented sizes. When
present it must be a positive number; scenes without it (every
current scene) validate exactly as before.
"""

from django.test import SimpleTestCase

from materials.script_validation import (
    ScriptValidationError, validate_script_document)


def document(framing="absent", layer_height="absent"):
    scene = {"id": "classroom", "segments": [
        {"id": "end", "type": "ending", "speaker": "", "text": ""}]}
    if framing != "absent":
        scene["framingScale"] = framing
    if layer_height != "absent":
        layer = {"kind": "picture", "id": "prop-1", "x": 50, "y": 50}
        if layer_height != "missing":
            layer["height"] = layer_height
        scene["layers"] = [layer]
    return {"id": "s", "title": "t", "start": "end", "words": {},
            "scenes": [scene]}


CATALOG = {("prop", "prop-1")}


class SceneFramingValidationTests(SimpleTestCase):
    def test_scene_without_framing_scale_passes(self):
        validate_script_document(document(), "1", set())

    def test_positive_framing_scales_pass(self):
        validate_script_document(document(0.44), "1", set())
        validate_script_document(document(1), "1", set())
        validate_script_document(document(2.5), "1", set())

    def test_non_positive_or_non_number_scales_are_rejected(self):
        for bad in (0, -0.5, "0.44", True, [0.44]):
            with self.assertRaises(ScriptValidationError) as caught:
                validate_script_document(document(bad), "1", set())
            self.assertIn("framingScale must be a positive number",
                          str(caught.exception), f"value={bad!r}")


class LayerHeightValidationTests(SimpleTestCase):
    """Layer heights (US-109 T03): a written height must be a
    positive number; a missing one is the derivation case (the
    item's baseHeight times the scene's framingScale, resolved
    by the player) and passes here."""

    def test_positive_layer_height_passes(self):
        validate_script_document(
            document(layer_height=44), "1", CATALOG)
        validate_script_document(
            document(layer_height=12.5), "1", CATALOG)

    def test_missing_layer_height_passes(self):
        validate_script_document(
            document(layer_height="missing"), "1", CATALOG)

    def test_non_positive_or_non_number_heights_are_rejected(self):
        for bad in (0, -3, "44", True):
            with self.assertRaises(ScriptValidationError) as caught:
                validate_script_document(
                    document(layer_height=bad), "1", CATALOG)
            self.assertIn("height must be a positive number",
                          str(caught.exception), f"value={bad!r}")
