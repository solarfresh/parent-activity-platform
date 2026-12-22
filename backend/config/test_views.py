from django.test import TestCase, override_settings
from rest_framework.test import APIClient


class RuntimeConfigTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    @override_settings(GOOGLE_CLIENT_ID="google-client-1",
                       GOOGLE_CLIENT_SECRET="must-not-leak")
    def test_returns_public_client_id_without_secret(self):
        response = self.client.get("/api/v1/config")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data, {"auth": {"googleClientId": "google-client-1"}})
        self.assertNotIn("must-not-leak", response.content.decode())

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_unconfigured_client_id_is_null(self):
        response = self.client.get("/api/v1/config")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data, {"auth": {"googleClientId": None}})
