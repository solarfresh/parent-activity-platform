"""Provider authorization-code exchange helpers (US-052 T01)."""

import json
import logging
import urllib.parse
import urllib.request

from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.response import Response

from .exceptions import ProviderExchangeError

logger = logging.getLogger(__name__)


def exchange_google_code(code, redirect_uri):
    """Exchange a Google authorization code for identity data.

    The access token is used once and discarded; no refresh token
    is requested or stored (US-052 D04).
    """
    client_id = getattr(settings, "GOOGLE_CLIENT_ID", "")
    client_secret = getattr(settings, "GOOGLE_CLIENT_SECRET", "")
    if not client_id or not client_secret:
        raise ProviderExchangeError("Google client settings are missing")
    data = urllib.parse.urlencode({
        "code": code,
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code",
    }).encode()
    try:
        with urllib.request.urlopen(
                "https://oauth2.googleapis.com/token", data=data,
                timeout=10) as response:
            token = json.loads(response.read())
        request = urllib.request.Request(
            "https://openidconnect.googleapis.com/v1/userinfo",
            headers={"Authorization": f"Bearer {token['access_token']}"})
        with urllib.request.urlopen(request, timeout=10) as response:
            info = json.loads(response.read())
    except Exception as error:
        logger.error("google code exchange failed: %s", error)
        raise ProviderExchangeError("Google code exchange failed") from error
    return {
        "provider": "google",
        "provider_user_id": info["sub"],
        "name": info.get("name", ""),
        "email": info.get("email", ""),
        "email_verified": bool(info.get("email_verified")),
        "email_permission_granted": bool(info.get("email")),
    }


def issue_login_cookie(response, user):
    expires = datetime.now(timezone.utc) + timedelta(
        days=settings.LOGIN_COOKIE_DAYS)
    token = jwt.encode(
        {"sub": str(user.pk), "exp": expires},
        settings.SECRET_KEY, algorithm="HS256")
    response.set_cookie(
        "login", token, httponly=True, samesite="Lax",
        secure=not settings.DEBUG, expires=expires)
    return response


def login_response(user):
    response = Response({
        "id": user.pk,
        "name": user.first_name,
        "roles": sorted(user.groups.values_list("name", flat=True)),
    })
    return issue_login_cookie(response, user)
def user_from_cookie(request):
    token = request.COOKIES.get("login")
    if not token:
        return None
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        logger.warning("invalid login cookie")
        return None
    return User.objects.filter(pk=payload.get("sub")).first()
