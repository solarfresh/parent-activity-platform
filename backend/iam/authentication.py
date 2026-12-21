"""Cookie JWT authentication for adrf async views (US-052 T04)."""

import logging

import jwt
from asgiref.sync import sync_to_async
from django.conf import settings
from django.contrib.auth import get_user_model

User = get_user_model()
from rest_framework.authentication import BaseAuthentication

logger = logging.getLogger(__name__)


class CookieJWTAuthentication(BaseAuthentication):
    """Authenticate from the HttpOnly login cookie.

    Public endpoints do not mount this, so they never read the
    cookie. Deactivation is enforced by PlatformRolePermission.
    """

    async def authenticate(self, request):
        token = request.COOKIES.get("login")
        if not token:
            return None
        try:
            payload = jwt.decode(
                token, settings.SECRET_KEY, algorithms=["HS256"])
        except jwt.PyJWTError:
            logger.warning("invalid login cookie")
            return None
        user = await sync_to_async(
            lambda: User.objects.filter(pk=payload.get("sub")).first())()
        if user is None:
            return None
        return user, None
