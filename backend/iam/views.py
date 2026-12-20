"""Provider login endpoints (US-052 T02)."""

import logging
from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from django.contrib.auth.models import User
from rest_framework.response import Response
from rest_framework.views import APIView

from .exceptions import (
    AccountDeactivated, AccountMergeConflict, ProviderExchangeError)
from .services import resolve_identity
from .utils import exchange_google_code

logger = logging.getLogger(__name__)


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


class GoogleLoginView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        code = request.data.get("code")
        redirect_uri = request.data.get("redirectUri")
        if not code or not redirect_uri:
            return Response({"detail": "code and redirectUri required"},
                            status=400)
        try:
            identity = exchange_google_code(code, redirect_uri)
        except ProviderExchangeError:
            return Response({"detail": "google exchange failed"}, status=401)
        try:
            user = resolve_identity(**identity)
        except AccountDeactivated:
            return Response({"detail": "account deactivated"}, status=403)
        except AccountMergeConflict:
            return Response({"detail": "account merge conflict"}, status=409)
        return login_response(user)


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


class MeView(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request):
        user = user_from_cookie(request)
        if user is None:
            return Response({"detail": "not logged in"}, status=401)
        if not user.is_active:
            return Response({"detail": "account deactivated"}, status=403)
        return Response({
            "id": user.pk,
            "name": user.first_name,
            "roles": sorted(user.groups.values_list("name", flat=True)),
        })


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        response = Response(status=204)
        response.delete_cookie("login")
        return response
