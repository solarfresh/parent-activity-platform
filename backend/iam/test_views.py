from unittest.mock import patch

from django.contrib.auth.models import Group, User
from django.test import TestCase
from rest_framework.test import APIClient

from .exceptions import ProviderExchangeError

IDENTITY = {
    "provider": "google", "provider_user_id": "g-1", "name": "小明",
    "email": "a@example.com", "email_verified": True,
    "email_permission_granted": True,
}


class GoogleLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        Group.objects.get_or_create(name="parent")

    def test_login_success(self):
        with patch("iam.views.exchange_google_code", return_value=IDENTITY):
            response = self.client.post(
                "/api/v1/auth/google",
                {"code": "code", "redirectUri": "http://localhost/callback"},
                format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "小明")
        self.assertIn("login", response.cookies)
        self.assertTrue(response.cookies["login"]["httponly"])

    def test_missing_code(self):
        response = self.client.post("/api/v1/auth/google", {}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_exchange_failed(self):
        with patch("iam.views.exchange_google_code",
                   side_effect=ProviderExchangeError("x")):
            response = self.client.post(
                "/api/v1/auth/google",
                {"code": "bad", "redirectUri": "http://localhost/callback"},
                format="json")
        self.assertEqual(response.status_code, 401)

    def test_deactivated(self):
        user = User.objects.create(username="a@example.com", is_active=False)
        from .models import Identity
        Identity.objects.create(
            user=user, provider="google", provider_user_id="g-1")
        with patch("iam.views.exchange_google_code", return_value=IDENTITY):
            response = self.client.post(
                "/api/v1/auth/google",
                {"code": "code", "redirectUri": "http://localhost/callback"},
                format="json")
        self.assertEqual(response.status_code, 403)


class MeLogoutTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create(
            username="a@example.com", first_name="小明")

    def login_cookie(self):
        from iam.utils import issue_login_cookie
        from rest_framework.response import Response
        response = issue_login_cookie(Response(), self.user)
        return response.cookies["login"].value

    def test_me(self):
        self.client.cookies["login"] = self.login_cookie()
        response = self.client.get("/api/v1/auth/me")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "小明")

    def test_me_without_cookie(self):
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)

    def test_me_tampered(self):
        self.client.cookies["login"] = self.login_cookie() + "x"
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)

    def test_me_deactivated(self):
        self.user.is_active = False
        self.user.save()
        self.client.cookies["login"] = self.login_cookie()
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 403)

    def test_logout(self):
        self.client.cookies["login"] = self.login_cookie()
        response = self.client.post("/api/v1/auth/logout")
        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.cookies["login"].value, "")


class GoogleBackendGapTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_merge_conflict_409(self):
        from .exceptions import AccountMergeConflict
        with patch("iam.views.resolve_identity",
                   side_effect=AccountMergeConflict("x")), \
                patch("iam.views.exchange_google_code", return_value=IDENTITY):
            response = self.client.post(
                "/api/v1/auth/google",
                {"code": "code", "redirectUri": "http://localhost/callback"},
                format="json")
        self.assertEqual(response.status_code, 409)

    def test_unverified_email_does_not_merge(self):
        existing = User.objects.create(username="a@example.com")
        from .models import Identity
        Identity.objects.create(
            user=existing, provider="line", provider_user_id="l-1",
            email="a@example.com", email_verified=True,
            email_permission_granted=True)
        identity = dict(IDENTITY, email_verified=False)
        with patch("iam.views.exchange_google_code", return_value=identity):
            response = self.client.post(
                "/api/v1/auth/google",
                {"code": "code", "redirectUri": "http://localhost/callback"},
                format="json")
        self.assertEqual(response.status_code, 200)
        self.assertNotEqual(response.data["id"], existing.pk)

    def test_logout_then_me_401(self):
        user = User.objects.create(username="c@example.com")
        from iam.utils import issue_login_cookie
        from rest_framework.response import Response
        self.client.cookies["login"] = issue_login_cookie(
            Response(), user).cookies["login"].value
        self.client.post("/api/v1/auth/logout")
        self.client.cookies.pop("login", None)
        self.assertEqual(self.client.get("/api/v1/auth/me").status_code, 401)

    def test_public_api_without_cookie(self):
        self.assertEqual(
            self.client.get("/api/v1/locations").status_code, 200)
