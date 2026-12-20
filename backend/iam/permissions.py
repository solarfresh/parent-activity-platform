"""Platform role permission for APIViews (US-051 T04).

RBAC for platform roles via Django Groups; ABAC for material
relations arrives with US-058 as its own permission class.
Unknown actions raise instead of returning a default.
"""

from asgiref.sync import sync_to_async
from rest_framework.permissions import BasePermission

ROLE_ADMIN = "admin"
ROLE_PARENT = "parent"

ACTION_MANAGE_ACCOUNTS = "manage_accounts"
ACTION_CHANGE_ROLES = "change_roles"
ACTION_PARENT = "parent"

_ADMIN_ACTIONS = {ACTION_MANAGE_ACCOUNTS, ACTION_CHANGE_ROLES}
_PARENT_ACTIONS = {ACTION_PARENT}
_KNOWN_ACTIONS = _ADMIN_ACTIONS | _PARENT_ACTIONS


class PlatformRolePermission(BasePermission):
    """Allow only users whose platform role may do the view's action.

    Views declare required_action; deactivated or anonymous users
    are always denied, so deactivation takes effect immediately.
    """

    async def has_permission(self, request, view):
        action = getattr(view, "required_action", None)
        if action is None:
            raise ValueError("view must declare required_action")
        if action not in _KNOWN_ACTIONS:
            raise ValueError(f"unknown action: {action}")
        user = request.user
        if user is None or not user.is_authenticated or not user.is_active:
            return False
        roles = set(await sync_to_async(
            lambda: list(user.groups.values_list("name", flat=True)))())
        if action in _ADMIN_ACTIONS:
            return ROLE_ADMIN in roles
        return bool(roles & {ROLE_ADMIN, ROLE_PARENT})
