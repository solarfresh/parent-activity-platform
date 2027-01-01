"""Scene framing scale in script documents (A20 / US-109 T02).

A scene may carry ``framingScale`` — the multiplier converting
world-unit sizes into stage-relative presented sizes. When
present it must be a positive number; scenes without it (every
current scene) validate exactly as before.
"""

from django.test import SimpleTestCase

from materials.script_validation import (
    ScriptValidationError, validate_script_document)


def document(framing="absent"):
    scene = {"id": "classroom", "segments": [
        {"id": "end", "type": "ending", "speaker": "", "text": ""}]}
    if framing != "absent":
        scene["framingScale"] = framing
    return {"id": "s", "title": "t", "start": "end", "words": {},
            "scenes": [scene]}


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
