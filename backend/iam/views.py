"""Provider login endpoints (US-052 T02)."""

import logging

from rest_framework.response import Response
from rest_framework.views import APIView

from .exceptions import (
    AccountDeactivated, AccountMergeConflict, ProviderExchangeError)
from .services import resolve_identity
from .utils import exchange_google_code, login_response, user_from_cookie

logger = logging.getLogger(__name__)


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
