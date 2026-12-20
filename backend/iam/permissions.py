"""Platform role checks (US-051 T04).

RBAC for platform roles via Django Groups; ABAC for material
relations arrives with US-058 and only replaces can() internals.
Unknown actions raise instead of returning a default.
"""

ROLE_ADMIN = "admin"
ROLE_PARENT = "parent"

ACTION_MANAGE_ACCOUNTS = "manage_accounts"
ACTION_CHANGE_ROLES = "change_roles"
ACTION_PARENT = "parent"

_ADMIN_ACTIONS = {ACTION_MANAGE_ACCOUNTS, ACTION_CHANGE_ROLES}
_PARENT_ACTIONS = {ACTION_PARENT}
_KNOWN_ACTIONS = _ADMIN_ACTIONS | _PARENT_ACTIONS


def can(user, action, target=None):
    if action not in _KNOWN_ACTIONS:
        raise ValueError(f"unknown action: {action}")
    if target is not None:
        raise NotImplementedError(
            "material relation checks arrive with US-058")
    if user is None or not user.is_authenticated or not user.is_active:
        return False
    roles = set(user.groups.values_list("name", flat=True))
    if action in _ADMIN_ACTIONS:
        return ROLE_ADMIN in roles
    return bool(roles & {ROLE_ADMIN, ROLE_PARENT})


try:
    from rest_framework.permissions import BasePermission
except ImportError:  # pragma: no cover
    BasePermission = object


class CanPermission(BasePermission):
    """DRF permission wrapping can(); views declare required_action."""

    required_action = None

    def has_permission(self, request, view):
        action = getattr(view, "required_action", self.required_action)
        if action is None:
            raise ValueError("view must declare required_action")
        return can(request.user, action)
