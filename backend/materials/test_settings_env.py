"""Settings environment schema (tracker T06, django-environ).

Settings are imported in a subprocess with a controlled environment,
because the values under test are read once at import time and the
test process itself already runs with its own settings loaded.
"""

import json
import os
import subprocess
import sys
from pathlib import Path

from django.test import SimpleTestCase

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_KEYS = ("DJANGO_SECRET_KEY", "DJANGO_DEBUG", "DJANGO_ALLOWED_HOSTS",
            "SQLITE_PATH", "CORS_ALLOW_ORIGIN")
PRINT_SETTINGS = (
    "import json;"
    "from config import settings as s;"
    "print(json.dumps({'debug': s.DEBUG, 'secret': s.SECRET_KEY,"
    " 'hosts': s.ALLOWED_HOSTS, 'sqlite': s.DATABASES['default']['NAME'],"
    " 'cors_all': s.CORS_ALLOW_ALL_ORIGINS,"
    " 'cors_origins': s.CORS_ALLOWED_ORIGINS}))"
)


def import_settings(overrides):
    env = {k: v for k, v in os.environ.items() if k not in ENV_KEYS}
    env.update(overrides)
    return subprocess.run([sys.executable, "-c", PRINT_SETTINGS],
                          cwd=BACKEND_DIR, env=env,
                          capture_output=True, text=True)


class SettingsEnvTests(SimpleTestCase):
    def test_development_defaults_without_environment(self):
        result = import_settings({})
        self.assertEqual(result.returncode, 0, result.stderr)
        values = json.loads(result.stdout)
        self.assertTrue(values["debug"])
        self.assertEqual(values["secret"], "dev-only-change-me")
        self.assertEqual(values["hosts"], ["*"])
        self.assertTrue(values["sqlite"].endswith("db.sqlite3"))
        self.assertTrue(values["cors_all"])

    def test_production_without_secret_fails_loudly(self):
        result = import_settings({"DJANGO_DEBUG": "0"})
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("DJANGO_SECRET_KEY", result.stderr)

    def test_production_with_secret_and_overrides(self):
        result = import_settings({
            "DJANGO_DEBUG": "0",
            "DJANGO_SECRET_KEY": "prod-secret",
            "DJANGO_ALLOWED_HOSTS": "example.com, api.example.com",
            "SQLITE_PATH": "/data/db.sqlite3",
            "CORS_ALLOW_ORIGIN": "https://example.com",
        })
        self.assertEqual(result.returncode, 0, result.stderr)
        values = json.loads(result.stdout)
        self.assertFalse(values["debug"])
        self.assertEqual(values["secret"], "prod-secret")
        self.assertEqual(values["hosts"], ["example.com", "api.example.com"])
        self.assertEqual(values["sqlite"], "/data/db.sqlite3")
        self.assertFalse(values["cors_all"])
        self.assertEqual(values["cors_origins"], ["https://example.com"])
