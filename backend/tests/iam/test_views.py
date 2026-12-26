from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group

User = get_user_model()
from django.test import TestCase
from rest_framework.test import APIClient

from iam.exceptions import ProviderExchangeError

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
        from iam.models import Identity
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
        from iam.exceptions import AccountMergeConflict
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
        from iam.models import Identity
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


class AdminAccountsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_group, _ = Group.objects.get_or_create(name="admin")
        self.parent_group, _ = Group.objects.get_or_create(name="parent")

    def _login(self, user):
        from iam.utils import issue_login_cookie
        from rest_framework.response import Response
        response = Response()
        issue_login_cookie(response, user)
        self.client.cookies["login"] = response.cookies["login"].value

    def test_admin_lists_accounts(self):
        admin = User.objects.create(username="admin@example.com", first_name="管理員")
        admin.groups.add(self.admin_group)
        self._login(admin)
        response = self.client.get("/api/v1/admin/accounts")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["name"], "管理員")

    def test_parent_denied(self):
        parent = User.objects.create(username="p@example.com")
        parent.groups.add(self.parent_group)
        self._login(parent)
        response = self.client.get("/api/v1/admin/accounts")
        self.assertEqual(response.status_code, 403)

    def test_anonymous_denied(self):
        response = self.client.get("/api/v1/admin/accounts")
        self.assertIn(response.status_code, (401, 403))


class AdminActionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin_group, _ = Group.objects.get_or_create(name="admin")
        self.admin = User.objects.create(username="a@example.com")
        self.admin.groups.add(self.admin_group)
        from iam.utils import issue_login_cookie
        from rest_framework.response import Response
        response = Response()
        issue_login_cookie(response, self.admin)
        self.client.cookies["login"] = response.cookies["login"].value

    def test_deactivate_and_log(self):
        target = User.objects.create(username="t@example.com")
        response = self.client.post(
            f"/api/v1/admin/accounts/{target.pk}/deactivate")
        self.assertEqual(response.status_code, 200)
        target.refresh_from_db()
        self.assertFalse(target.is_active)
        from iam.models import AdminActionLog
        self.assertEqual(AdminActionLog.objects.count(), 1)

    def test_last_admin_cannot_deactivate_self(self):
        response = self.client.post(
            f"/api/v1/admin/accounts/{self.admin.pk}/deactivate")
        self.assertEqual(response.status_code, 409)

    def test_change_roles(self):
        target = User.objects.create(username="t2@example.com")
        response = self.client.post(
            f"/api/v1/admin/accounts/{target.pk}/roles",
            {"roles": ["parent"]}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            list(target.groups.values_list("name", flat=True)), ["parent"])


class AdminGroupsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        admin_group, _ = Group.objects.get_or_create(name="admin")
        self.admin = User.objects.create(username="g@example.com")
        self.admin.groups.add(admin_group)
        from iam.utils import issue_login_cookie
        from rest_framework.response import Response
        response = Response()
        issue_login_cookie(response, self.admin)
        self.client.cookies["login"] = response.cookies["login"].value

    def test_create_group(self):
        response = self.client.post(
            "/api/v1/admin/groups",
            {"name": "editor", "actions": ["parent"]}, format="json")
        self.assertEqual(response.status_code, 201)
        from iam.models import GroupAction
        self.assertTrue(GroupAction.objects.filter(
            group__name="editor", action="parent").exists())

    def test_duplicate_group(self):
        response = self.client.post(
            "/api/v1/admin/groups", {"name": "admin"}, format="json")
        self.assertEqual(response.status_code, 409)
