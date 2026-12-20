import json
import logging
import urllib.parse
import urllib.request
import uuid

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction

from .exceptions import (
    AccountDeactivated, AccountMergeConflict, ProviderExchangeError)
from .models import Identity

logger = logging.getLogger(__name__)


@transaction.atomic
def resolve_identity(provider, provider_user_id, name="", email="", email_verified=False,
                     email_permission_granted=False, phone="",
                     phone_verified=False, phone_permission_granted=False):
    """Resolve a verified third-party identity to a platform User.

    Not an API endpoint: each provider's backend interface exchanges
    the authorization code for identity data, then calls this.
    Only verified, permission-granted email/phone may merge accounts
    or be written to the User for display (D05).
    """
    email = email.strip().lower()
    phone = phone.strip()
    identity = Identity.objects.select_for_update().filter(
        provider=provider, provider_user_id=provider_user_id).first()
    if identity is not None:
        user = identity.user
        if email:
            identity.email = email
            identity.email_verified = email_verified
            identity.email_permission_granted = email_permission_granted
        if phone:
            identity.phone = phone
            identity.phone_verified = phone_verified
            identity.phone_permission_granted = phone_permission_granted
        identity.save()
    else:
        candidates = set()
        if email and email_verified and email_permission_granted:
            candidates.update(Identity.objects.filter(
                email=email, email_verified=True,
                email_permission_granted=True).values_list("user_id", flat=True))
        if phone and phone_verified and phone_permission_granted:
            candidates.update(Identity.objects.filter(
                phone=phone, phone_verified=True,
                phone_permission_granted=True).values_list("user_id", flat=True))
        if len(candidates) > 1:
            logger.error("account merge conflict provider=%s", provider)
            raise AccountMergeConflict(
                "verified email and phone belong to different accounts")
        identity_id = uuid.uuid4()
        if candidates:
            user = User.objects.get(pk=candidates.pop())
        else:
            user = User(username=(email if email and email_verified and email_permission_granted else f"{provider}-{identity_id}")[:150],
                        first_name=name.strip()[:150])
            user.set_unusable_password()
            user.save()
        identity = Identity.objects.create(
            id=identity_id, user=user, provider=provider, provider_user_id=provider_user_id,
            email=email, email_verified=email_verified,
            email_permission_granted=email_permission_granted,
            phone=phone, phone_verified=phone_verified,
            phone_permission_granted=phone_permission_granted)
    if not user.is_active:
        raise AccountDeactivated("account is deactivated")
    if email and email_permission_granted and not user.email:
        user.email = email
        user.save(update_fields=["email"])
    return user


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
