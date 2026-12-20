from django.contrib.auth.models import Group, User
from django.test import TestCase

from .permissions import (
    ACTION_CHANGE_ROLES, ACTION_MANAGE_ACCOUNTS, ACTION_PARENT,
    PlatformRolePermission, can)


class CanTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username="admin-1")
        self.admin.groups.add(Group.objects.get(name="admin"))
        self.parent = User.objects.create_user(username="parent-1")
        self.parent.groups.add(Group.objects.get(name="parent"))

    def test_admin_manage_actions(self):
        self.assertTrue(can(self.admin, ACTION_MANAGE_ACCOUNTS))
        self.assertTrue(can(self.admin, ACTION_CHANGE_ROLES))
        self.assertTrue(can(self.admin, ACTION_PARENT))

    def test_parent_denied_manage_actions(self):
        self.assertTrue(can(self.parent, ACTION_PARENT))
        self.assertFalse(can(self.parent, ACTION_MANAGE_ACCOUNTS))
        self.assertFalse(can(self.parent, ACTION_CHANGE_ROLES))

    def test_deactivated_denied(self):
        self.parent.is_active = False
        self.parent.save()
        self.assertFalse(can(self.parent, ACTION_PARENT))

    def test_no_group_and_anonymous_denied(self):
        plain = User.objects.create_user(username="plain-1")
        self.assertFalse(can(plain, ACTION_PARENT))
        self.assertFalse(can(None, ACTION_PARENT))

    def test_unknown_action_raises(self):
        with self.assertRaises(ValueError):
            can(self.admin, "publish_material")

    def test_target_not_implemented(self):
        with self.assertRaises(NotImplementedError):
            can(self.admin, ACTION_PARENT, target=object())


class _Request:
    def __init__(self, user):
        self.user = user


class _View:
    required_action = ACTION_MANAGE_ACCOUNTS


class PlatformRolePermissionTests(TestCase):
    def test_admin_allowed_parent_denied(self):
        admin = User.objects.create_user(username="admin-2")
        admin.groups.add(Group.objects.get(name="admin"))
        parent = User.objects.create_user(username="parent-2")
        parent.groups.add(Group.objects.get(name="parent"))
        permission = PlatformRolePermission()
        self.assertTrue(permission.has_permission(_Request(admin), _View()))
        self.assertFalse(permission.has_permission(_Request(parent), _View()))
