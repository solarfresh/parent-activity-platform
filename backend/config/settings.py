import mimetypes
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent
# Environment variables are read through one typed schema (tracker
# T06, django-environ) instead of scattered os.environ.get calls.
# Development defaults keep local startup zero-config; production
# (DEBUG off) has no secret-key default below, so a missing
# DJANGO_SECRET_KEY fails loudly instead of silently running with
# the development secret.
env = environ.Env(
    DJANGO_DEBUG=(bool, True),
    DJANGO_ALLOWED_HOSTS=(list, ["*"]),
    SQLITE_PATH=(str, str(BASE_DIR / "db.sqlite3")),
    CORS_ALLOW_ORIGIN=(str, "*"),
)
DEBUG = env.bool("DJANGO_DEBUG")
SECRET_KEY = env.str("DJANGO_SECRET_KEY", default="")
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = "dev-only-change-me"
    else:
        raise RuntimeError(
            "DJANGO_SECRET_KEY is required when DEBUG is off"
        )
ALLOWED_HOSTS = [host.strip() for host in env.list("DJANGO_ALLOWED_HOSTS")
                 if host.strip()]
AUTH_USER_MODEL = "iam.User"

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "corsheaders",
    "materials",
    "iam",
]
# CorsMiddleware first so preflight answers and CORS headers also
# cover responses from later middleware (tracker T04).
# WhiteNoise (tracker T05) serves collected static files from the app process, so production deployment needs
# no separate static file server. It sits after CorsMiddleware so
# CORS headers still cover static responses.
MIDDLEWARE = ["corsheaders.middleware.CorsMiddleware",
              "whitenoise.middleware.WhiteNoiseMiddleware",
              "django.middleware.common.CommonMiddleware"]
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# Catalog media (US-097): files stored by the catalog media
# foundation live under MEDIA_ROOT and are served by Django itself
# in every environment (see config.urls). WhiteNoise serves only
# collected static files — it does not serve media — so media goes
# through django.views.static.serve; the accepted cost is that the
# app process serves the bytes without long-lived cache headers,
# which is negligible at the project's current scale. Moving media
# to a proxy or object storage is a deployment decision (US-002)
# and would not change these URLs.
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"
# django.views.static.serve labels responses from Python's
# mimetypes table, whose built-in map has no .webp — a system
# without /etc/mime.types (e.g. the python:*-slim image) serves
# every catalog picture as application/octet-stream, which
# browsers download instead of rendering in <img>. The service
# declares the media types it serves itself instead of depending
# on the deployment environment's mime database.
mimetypes.add_type("image/webp", ".webp", True)
ROOT_URLCONF = "config.urls"
GOOGLE_CLIENT_ID = env("GOOGLE_CLIENT_ID", default="")
GOOGLE_CLIENT_SECRET = env("GOOGLE_CLIENT_SECRET", default="")
LOGIN_COOKIE_DAYS = 30
# Swagger UI (DEBUG only) renders drf-spectacular's template.
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates",
              "DIRS": [], "APP_DIRS": True, "OPTIONS": {"context_processors": []}}]
ASGI_APPLICATION = "config.asgi.application"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3",
                         "NAME": env.str("SQLITE_PATH")}}
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
# CORS (tracker T04, django-cors-headers replacing the hand-written
# middleware): CORS_ALLOW_ORIGIN stays the configuration surface --
# "*" allows every origin, otherwise a comma-separated origin list.
# Allowed headers/methods keep the previous hand-written values.
_cors_allow_origin = env.str("CORS_ALLOW_ORIGIN")
CORS_ALLOW_ALL_ORIGINS = _cors_allow_origin == "*"
CORS_ALLOWED_ORIGINS = ([] if CORS_ALLOW_ALL_ORIGINS else
                        [o.strip() for o in _cors_allow_origin.split(",") if o.strip()])
CORS_ALLOW_HEADERS = ["authorization", "content-type"]
CORS_ALLOW_METHODS = ["GET", "OPTIONS"]

# DRF is introduced (tracker T02) for serializers now and for
# authentication/permissions/validation at the member-management
# milestone. Authentication and permissions are configured here but
# not enabled yet: no authenticators run and every endpoint allows
# any caller at the DRF layer, while the existing family API key
# check (iam.auth) and the public-read endpoints keep their
# current behavior. JSON only: the API has no browsable HTML surface.
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    # API docs are generated from the serializers (tracker T03)
    # instead of a hand-written README table.
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Parent Activity Platform API",
    "DESCRIPTION": (
        "Shared parent-child activity materials. Published situations and "
        "town map places are public; every other endpoint requires a "
        "family API key (Authorization: Bearer <key>)."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

# Logging always goes to the console (the process stderr, collected by
# Docker), regardless of DEBUG. Django's default config only sends
# request errors to the console in debug mode and to mail_admins
# otherwise, which hid the cause of a production-shaped 500 behind a
# bare access-log line (issue #189). The root logger is included so
# application loggers (for example iam.utils) share the same outlet
# and format; WARNING keeps third-party noise down.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "console": {
            "format": "%(asctime)s %(levelname)s %(name)s %(message)s",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "console",
        },
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": "INFO",
            "propagate": False,
        },
    },
    "root": {
        "handlers": ["console"],
        "level": "WARNING",
    },
}
