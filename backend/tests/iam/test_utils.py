from django.test import TestCase


class ExchangeGoogleCodeTests(TestCase):
    def test_missing_settings_raises(self):
        from django.test import override_settings
        from iam.exceptions import ProviderExchangeError
        from iam.utils import exchange_google_code
        with override_settings(GOOGLE_CLIENT_ID="", GOOGLE_CLIENT_SECRET=""):
            with self.assertRaises(ProviderExchangeError):
                exchange_google_code("code", "http://localhost/callback")

    def test_exchange_returns_identity(self):
        import json
        from unittest.mock import MagicMock, patch
        from django.test import override_settings
        from iam.utils import exchange_google_code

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
