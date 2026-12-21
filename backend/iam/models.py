import uuid

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class ApiKey(models.Model):
    """Family API key for read-only material access (US-025: moved
    out of materials so account logic lives in iam)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    key_hash = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Identity(models.Model):
    """One third-party login binding to a platform User (US-051).

    The User is mainly the association anchor; provider data lives
    here, recorded separately per identity. Email and phone each
    carry their own verification and permission states: only a
    verified, permission-granted value may take part in account
    merging or be copied to the User for display (D05).
    """

    class Provider(models.TextChoices):
        GOOGLE = "google", "Google"
        LINE = "line", "LINE"
        META = "meta", "Meta"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="identities")
    provider = models.CharField(max_length=16, choices=Provider.choices)
    provider_user_id = models.CharField(max_length=255)
    email = models.EmailField(blank=True, default="", db_index=True)
    email_verified = models.BooleanField(default=False)
    email_permission_granted = models.BooleanField(default=False)
    phone = models.CharField(max_length=32, blank=True, default="", db_index=True)
    phone_verified = models.BooleanField(default=False)
    phone_permission_granted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "provider_user_id"],
                name="unique_provider_identity"),
            models.CheckConstraint(
                condition=models.Q(email_verified=False, email_permission_granted=False)
                | ~models.Q(email=""),
                name="identity_email_present_when_verified_or_granted"),
            models.CheckConstraint(
                condition=models.Q(phone_verified=False, phone_permission_granted=False)
                | ~models.Q(phone=""),
                name="identity_phone_present_when_verified_or_granted"),
        ]

    def save(self, *args, **kwargs):
        self.email = self.email.strip().lower()
        self.phone = self.phone.strip()
        super().save(*args, **kwargs)


class AdminActionLog(models.Model):
    """Read-only operation record for admin actions (US-055 D04)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="admin_actions")
    target = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="admin_action_targets")
    action = models.CharField(max_length=32)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)



class User(AbstractUser):
    """Platform user with UUID id (Auraflux-Auth shape)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)


class GroupAction(models.Model):
    """Action granted to a role group, stored in DB (US-063 D02)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group = models.ForeignKey(
        "auth.Group", on_delete=models.CASCADE, related_name="actions")
    action = models.CharField(max_length=64)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["group", "action"], name="unique_group_action"),
        ]
