from asgiref.sync import async_to_sync
from django.contrib.auth import get_user_model

User = get_user_model()
from django.test import RequestFactory, TestCase
from rest_framework.response import Response

from iam.authentication import CookieJWTAuthentication
from iam.utils import issue_login_cookie


class CookieJWTAuthenticationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create(username="a@example.com")
        self.auth = CookieJWTAuthentication()
        self.factory = RequestFactory()

    def request_with_cookie(self, value):
        request = self.factory.get("/")
        request.COOKIES["login"] = value
        return request

    def test_valid_cookie(self):
        response = issue_login_cookie(Response(), self.user)
        request = self.request_with_cookie(response.cookies["login"].value)
        user, _ = async_to_sync(self.auth.authenticate)(request)
        self.assertEqual(user.pk, self.user.pk)

    def test_no_cookie(self):
        request = self.factory.get("/")
        self.assertIsNone(async_to_sync(self.auth.authenticate)(request))

    def test_tampered_cookie(self):
        response = issue_login_cookie(Response(), self.user)
        request = self.request_with_cookie(
            response.cookies["login"].value + "x")
        self.assertIsNone(async_to_sync(self.auth.authenticate)(request))
