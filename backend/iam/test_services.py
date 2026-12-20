from django.contrib.auth.models import User
from django.test import TestCase

from .models import Identity
from .exceptions import AccountDeactivated, AccountMergeConflict
from .services import resolve_identity


def verified_email(email):
    return dict(email=email, email_verified=True, email_permission_granted=True)


class ResolveIdentityTests(TestCase):
    def test_new_identity_creates_user(self):
        user = resolve_identity("google", "g-1", **verified_email("a@example.com"))
        self.assertEqual(user.email, "a@example.com")
        self.assertFalse(user.has_usable_password())

    def test_same_email_merges(self):
        first = resolve_identity("google", "g-1", **verified_email("a@example.com"))
        second = resolve_identity("line", "l-1", **verified_email("a@example.com"))
        self.assertEqual(first.pk, second.pk)
        self.assertEqual(first.identities.count(), 2)

    def test_existing_identity_returns_same_user(self):
        first = resolve_identity("google", "g-1")
        again = resolve_identity("google", "g-1")
        self.assertEqual(first.pk, again.pk)

    def test_unverified_email_does_not_merge(self):
        first = resolve_identity("google", "g-1", **verified_email("a@example.com"))
        second = resolve_identity(
            "meta", "m-1", email="a@example.com", email_verified=False,
            email_permission_granted=True)
        self.assertNotEqual(first.pk, second.pk)

    def test_ungranted_email_not_written_to_user(self):
        user = resolve_identity(
            "google", "g-1", email="a@example.com", email_verified=True,
            email_permission_granted=False)
        self.assertEqual(user.email, "")

    def test_deactivated_user_rejected(self):
        user = resolve_identity("google", "g-1", **verified_email("a@example.com"))
        user.is_active = False
        user.save()
        with self.assertRaises(AccountDeactivated):
            resolve_identity("google", "g-1", **verified_email("a@example.com"))

    def test_email_phone_conflict_rejected(self):
        resolve_identity("google", "g-1", **verified_email("a@example.com"))
        resolve_identity(
            "line", "l-1", phone="0912345678", phone_verified=True,
            phone_permission_granted=True)
        with self.assertRaises(AccountMergeConflict):
            resolve_identity(
                "meta", "m-1", phone="0912345678", phone_verified=True,
                phone_permission_granted=True, **verified_email("a@example.com"))


class UsernameTests(TestCase):
    def test_username_from_first_name_not_changed_later(self):
        first = resolve_identity("google", "g-9", name="小明", **verified_email("b@example.com"))
        self.assertEqual(first.username, "b@example.com")
        self.assertEqual(first.first_name, "小明")
        again = resolve_identity("line", "l-9", name="阿明", **verified_email("b@example.com"))
        self.assertEqual(again.username, "b@example.com")
        self.assertEqual(again.first_name, "小明")


class MergeGapTests(TestCase):
    def test_relogin_without_email_keeps_flags(self):
        resolve_identity("google", "g-7", **verified_email("c@example.com"))
        resolve_identity("google", "g-7")
        identity = Identity.objects.get(provider="google", provider_user_id="g-7")
        self.assertTrue(identity.email_verified)
        self.assertTrue(identity.email_permission_granted)
        merged = resolve_identity("line", "l-7", **verified_email("c@example.com"))
        self.assertEqual(merged.identities.count(), 2)

    def test_same_phone_merges(self):
        phone = dict(phone="0912345678", phone_verified=True,
                     phone_permission_granted=True)
        first = resolve_identity("google", "g-8", **phone)
        second = resolve_identity("meta", "m-8", **phone)
        self.assertEqual(first.pk, second.pk)


class ExchangeGoogleCodeTests(TestCase):
    def test_missing_settings_raises(self):
        from django.test import override_settings
        from .exceptions import ProviderExchangeError
        from .services import exchange_google_code
        with override_settings(GOOGLE_CLIENT_ID="", GOOGLE_CLIENT_SECRET=""):
            with self.assertRaises(ProviderExchangeError):
                exchange_google_code("code", "http://localhost/callback")

    def test_exchange_returns_identity(self):
        import json
        from unittest.mock import MagicMock, patch
        from django.test import override_settings
        from .services import exchange_google_code

        def fake_urlopen(request, data=None, timeout=10):
            url = request if isinstance(request, str) else request.full_url
            payload = ({"access_token": "token"} if "token" in url else
                       {"sub": "g-1", "name": "小明",
                        "email": "a@example.com", "email_verified": True})
            response = MagicMock()
            response.read.return_value = json.dumps(payload).encode()
            response.__enter__.return_value = response
            return response

        with override_settings(GOOGLE_CLIENT_ID="id", GOOGLE_CLIENT_SECRET="secret"):
            with patch("urllib.request.urlopen", side_effect=fake_urlopen):
                identity = exchange_google_code("code", "http://localhost/callback")
        self.assertEqual(identity["provider_user_id"], "g-1")
        self.assertTrue(identity["email_verified"])
