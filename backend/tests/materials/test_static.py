"""WhiteNoise static file serving (tracker T05).

Production serves collected static files from the app process, so
deployment needs no separate static server. These tests pin the
wiring: middleware present, STATIC_ROOT configured, and collectstatic
actually gathers installed-app assets WhiteNoise will serve.
"""
import tempfile
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.test import SimpleTestCase, override_settings


class WhiteNoiseWiringTests(SimpleTestCase):
    def test_middleware_and_static_root_configured(self):
        self.assertIn(
            "whitenoise.middleware.WhiteNoiseMiddleware", settings.MIDDLEWARE)
        self.assertIn("django.contrib.staticfiles", settings.INSTALLED_APPS)
        self.assertTrue(str(settings.STATIC_ROOT).endswith("staticfiles"))
        self.assertEqual(settings.STATIC_URL, "/static/")

    def test_collectstatic_gathers_swagger_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            with override_settings(STATIC_ROOT=Path(tmp)):
                call_command("collectstatic", "--noinput", verbosity=0)
            collected = list(Path(tmp).rglob("*"))
            names = [p.name for p in collected if p.is_file()]
            self.assertTrue(names, "collectstatic collected nothing")
            # Installed apps ship static assets (rest_framework
            # today); those are what WhiteNoise serves in production.
            self.assertTrue(
                any("rest_framework" in str(p) for p in collected),
                f"no app assets in {names[:20]}")
