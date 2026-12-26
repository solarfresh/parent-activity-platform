from django.contrib.auth import get_user_model

User = get_user_model()
from django.db import IntegrityError, transaction
from django.test import TestCase

from iam.models import Identity


class IdentityModelTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="parent-1")

    def test_bind_identity_to_user(self):
        identity = Identity.objects.create(
            user=self.user, provider="google", provider_user_id="g-1",
            email="Parent@Example.com ", email_verified=True,
            email_permission_granted=True)
        self.assertEqual(identity.email, "parent@example.com")
        self.assertEqual(self.user.identities.count(), 1)

    def test_same_user_three_providers(self):
        for provider in ["google", "line", "meta"]:
            Identity.objects.create(
                user=self.user, provider=provider, provider_user_id="same-id")
        self.assertEqual(self.user.identities.count(), 3)

    def test_duplicate_provider_identity_rejected(self):
        Identity.objects.create(
            user=self.user, provider="google", provider_user_id="g-1")
        other = User.objects.create_user(username="parent-2")
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Identity.objects.create(
                    user=other, provider="google", provider_user_id="g-1")

    def test_verified_without_email_rejected(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Identity.objects.create(
                    user=self.user, provider="line", provider_user_id="l-1",
                    email_verified=True)
