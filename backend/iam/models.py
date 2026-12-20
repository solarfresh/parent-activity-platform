import uuid

from django.db import models


class ApiKey(models.Model):
    """Family API key for read-only material access (US-025: moved
    out of materials so account logic lives in iam)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    key_hash = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
