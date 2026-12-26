from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group

User = get_user_model()
from asgiref.sync import async_to_sync
from django.test import TestCase

from iam.permissions import (
    ACTION_CHANGE_ROLES, ACTION_MANAGE_ACCOUNTS, ACTION_PARENT,
    PlatformRolePermission)


class _Request:
    def __init__(self, user):
        self.user = user


class _View:
    def __init__(self, action):
        self.required_action = action


class PlatformRolePermissionTests(TestCase):
    def setUp(self):
        self.permission = PlatformRolePermission()
        self.admin = User.objects.create_user(username="admin-1")
        self.admin.groups.add(Group.objects.get(name="admin"))
        self.parent = User.objects.create_user(username="parent-1")
        self.parent.groups.add(Group.objects.get(name="parent"))

    def allowed(self, user, action):
        return async_to_sync(self.permission.has_permission)(_Request(user), _View(action))

    def test_admin_manage_actions(self):
        self.assertTrue(self.allowed(self.admin, ACTION_MANAGE_ACCOUNTS))
        self.assertTrue(self.allowed(self.admin, ACTION_CHANGE_ROLES))
        self.assertTrue(self.allowed(self.admin, ACTION_PARENT))

    def test_parent_denied_manage_actions(self):
        self.assertTrue(self.allowed(self.parent, ACTION_PARENT))
        self.assertFalse(self.allowed(self.parent, ACTION_MANAGE_ACCOUNTS))
        self.assertFalse(self.allowed(self.parent, ACTION_CHANGE_ROLES))

    def test_deactivated_denied(self):
        self.parent.is_active = False
        self.parent.save()
        self.assertFalse(self.allowed(self.parent, ACTION_PARENT))

    def test_no_group_and_anonymous_denied(self):
        plain = User.objects.create_user(username="plain-1")
        self.assertFalse(self.allowed(plain, ACTION_PARENT))
        self.assertFalse(self.allowed(None, ACTION_PARENT))

    def test_unknown_action_raises(self):
        with self.assertRaises(ValueError):
            self.allowed(self.admin, "publish_material")


class RoleGroupMigrationTests(TestCase):
    def test_groups_exist_once(self):
        self.assertEqual(Group.objects.filter(name="admin").count(), 1)
        self.assertEqual(Group.objects.filter(name="parent").count(), 1)
        Group.objects.get_or_create(name="admin")
        self.assertEqual(Group.objects.filter(name="admin").count(), 1)
