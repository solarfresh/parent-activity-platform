"""Provider login endpoints (US-052 T02/T03), adrf async views."""

import logging

from adrf.views import APIView
from asgiref.sync import sync_to_async
from rest_framework.response import Response

from .exceptions import (
    AccountDeactivated, AccountMergeConflict, ProviderExchangeError)
from .services import resolve_identity
from .authentication import CookieJWTAuthentication
from django.contrib.auth import get_user_model

from .models import AdminActionLog, GroupAction
from .permissions import (
    ACTION_CHANGE_ROLES, ACTION_MANAGE_ACCOUNTS, ROLE_ADMIN,
    PlatformRolePermission)
from .serializers import AdminAccountSerializer
from .utils import exchange_google_code, login_response

logger = logging.getLogger(__name__)


class GoogleLoginView(APIView):
    authentication_classes = []
    permission_classes = []

    async def post(self, request):
        code = request.data.get("code")
        redirect_uri = request.data.get("redirectUri")
        if not code or not redirect_uri:
            return Response({"detail": "code and redirectUri required"},
                            status=400)
        try:
            identity = await sync_to_async(exchange_google_code)(
                code, redirect_uri)
        except ProviderExchangeError:
            return Response({"detail": "google exchange failed"}, status=401)
        try:
            user = await sync_to_async(resolve_identity)(**identity)
        except AccountDeactivated:
            return Response({"detail": "account deactivated"}, status=403)
        except AccountMergeConflict:
            return Response({"detail": "account merge conflict"}, status=409)
        return await sync_to_async(login_response)(user)


class MeView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = []

    async def get(self, request):
        user = request.user
        if user is None or not user.is_authenticated:
            return Response({"detail": "not logged in"}, status=401)
        if not user.is_active:
            return Response({"detail": "account deactivated"}, status=403)
        roles = await sync_to_async(
            lambda: sorted(user.groups.values_list("name", flat=True)))()
        return Response({
            "id": user.pk, "name": user.first_name, "roles": roles})


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = []

    async def post(self, request):
        response = Response(status=204)
        response.delete_cookie("login")
        return response


class AdminAccountsView(APIView):
    """Account list for admins (US-055 T02)."""

    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [PlatformRolePermission]
    required_action = ACTION_MANAGE_ACCOUNTS

    serializer_class = AdminAccountSerializer

    async def get(self, request):
        def accounts():
            users = get_user_model().objects.prefetch_related(
                "groups").order_by("pk")
            return AdminAccountSerializer(users, many=True).data

        return Response(await sync_to_async(accounts)())


class AdminDeactivateView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [PlatformRolePermission]
    required_action = ACTION_MANAGE_ACCOUNTS

    async def post(self, request, id):
        actor = request.user

        def deactivate():
            target = get_user_model().objects.get(pk=id)
            if target.pk == actor.pk:
                admins = get_user_model().objects.filter(
                    groups__name=ROLE_ADMIN, is_active=True).distinct().count()
                if admins <= 1:
                    return None
            before = {"isActive": target.is_active}
            target.is_active = False
            target.save(update_fields=["is_active"])
            AdminActionLog.objects.create(
                actor=actor, target=target, action="deactivate",
                before=before, after={"isActive": False})
            return target

        try:
            target = await sync_to_async(deactivate)()
        except get_user_model().DoesNotExist:
            return Response({"detail": "account not found"}, status=404)
        if target is None:
            return Response(
                {"detail": "last admin cannot deactivate self"}, status=409)
        return Response({"id": str(id), "isActive": False})


class AdminRolesView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [PlatformRolePermission]
    required_action = ACTION_CHANGE_ROLES

    async def post(self, request, id):
        actor = request.user
        roles = request.data.get("roles") or []

        def change():
            from django.contrib.auth.models import Group
            target = get_user_model().objects.get(pk=id)
            before = {"roles": sorted(
                target.groups.values_list("name", flat=True))}
            groups = [Group.objects.get_or_create(name=name)[0]
                      for name in roles]
            target.groups.set(groups)
            AdminActionLog.objects.create(
                actor=actor, target=target, action="change_roles",
                before=before, after={"roles": sorted(roles)})
            return target

        try:
            target = await sync_to_async(change)()
        except get_user_model().DoesNotExist:
            return Response({"detail": "account not found"}, status=404)
        return Response({"id": str(id), "roles": sorted(roles)})


class AdminGroupsView(APIView):
    authentication_classes = [CookieJWTAuthentication]
    permission_classes = [PlatformRolePermission]
    required_action = ACTION_CHANGE_ROLES

    async def post(self, request):
        name = (request.data.get("name") or "").strip()
        actions = request.data.get("actions") or []
        if not name:
            return Response({"detail": "name required"}, status=400)

        def create():
            from django.contrib.auth.models import Group
            if Group.objects.filter(name=name).exists():
                return None
            group = Group.objects.create(name=name)
            for action in actions:
                GroupAction.objects.create(group=group, action=action)
            return group

        group = await sync_to_async(create)()
        if group is None:
            return Response({"detail": "group exists"}, status=409)
        return Response(
            {"name": group.name, "actions": sorted(actions)}, status=201)
