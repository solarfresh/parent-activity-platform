"""Logging configuration (issue #189 T01).

The behavior under test is what reaches the process stderr -- the
console Docker collects -- under a given DEBUG value, so each case
runs Django setup in a subprocess with a controlled environment,
like materials/test_settings_env.py.
"""

import os
import subprocess
import sys
from pathlib import Path

from django.test import SimpleTestCase

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_KEYS = ("DJANGO_SECRET_KEY", "DJANGO_DEBUG")
EMIT_LOGS = (
    "import django, logging;"
    "django.setup();"
    "logging.getLogger('django.request').error('request-error-marker');"
    "logging.getLogger('iam.utils').error('app-error-marker');"
    "logging.getLogger('third.party').info('info-noise-marker')"
)


def emit_logs(overrides):
    env = {k: v for k, v in os.environ.items() if k not in ENV_KEYS}
    env.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    env.update(overrides)
    return subprocess.run([sys.executable, "-c", EMIT_LOGS],
                          cwd=BACKEND_DIR, env=env,
                          capture_output=True, text=True)


class LoggingTests(SimpleTestCase):
    def test_request_error_reaches_console_with_debug_off(self):
        # The 500 traceback path: django.request ERROR must reach the
        # console in production shape, not only mail_admins.
        result = emit_logs({"DJANGO_DEBUG": "0",
                            "DJANGO_SECRET_KEY": "prod-secret"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("request-error-marker", result.stderr)

    def test_error_not_duplicated_with_debug_on(self):
        result = emit_logs({"DJANGO_DEBUG": "1"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stderr.count("request-error-marker"), 1)

    def test_app_logger_error_reaches_console(self):
        result = emit_logs({"DJANGO_DEBUG": "0",
                            "DJANGO_SECRET_KEY": "prod-secret"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("app-error-marker", result.stderr)

    def test_third_party_info_below_root_warning_is_dropped(self):
        result = emit_logs({"DJANGO_DEBUG": "0",
                            "DJANGO_SECRET_KEY": "prod-secret"})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("info-noise-marker", result.stderr)
