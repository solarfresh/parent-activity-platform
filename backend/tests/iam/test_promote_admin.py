"""Tests for the promote_admin maintainer command (US-054)."""

from io import StringIO

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.core.management.base import CommandError
from asgiref.sync import async_to_sync
from django.test import TestCase

from iam.permissions import ACTION_MANAGE_ACCOUNTS, PlatformRolePermission

User = get_user_model()


class _Request:
    def __init__(self, user):
        self.user = user


class _View:
    required_action = ACTION_MANAGE_ACCOUNTS


class PromoteAdminTests(TestCase):
    def setUp(self):
        self.parent = User.objects.create_user(
            username="parent@example.com", email="parent@example.com")
        self.parent.groups.add(Group.objects.get(name="parent"))

    def run_command(self, email):
        out = StringIO()
        call_command("promote_admin", email, stdout=out)
        return out.getvalue()

    def test_promotes_existing_parent_to_admin(self):
        output = self.run_command("parent@example.com")
        self.assertIn("is now an admin", output)
        self.assertTrue(
            self.parent.groups.filter(name="admin").exists())
        allowed = async_to_sync(
            PlatformRolePermission().has_permission)(
                _Request(self.parent), _View())
        self.assertTrue(allowed)

    def test_email_match_is_case_insensitive(self):
        self.run_command("Parent@Example.com")
        self.assertTrue(
            self.parent.groups.filter(name="admin").exists())

    def test_unknown_email_errors_and_creates_nothing(self):
        with self.assertRaises(CommandError):
            self.run_command("nobody@example.com")
        self.assertFalse(
            User.objects.filter(email="nobody@example.com").exists())

    def test_repeat_run_is_idempotent(self):
        self.run_command("parent@example.com")
        output = self.run_command("parent@example.com")
        self.assertIn("already an admin", output)
        self.assertEqual(
            self.parent.groups.filter(name="admin").count(), 1)

    def test_deactivated_account_is_not_promoted(self):
        self.parent.is_active = False
        self.parent.save(update_fields=["is_active"])
        with self.assertRaises(CommandError):
            self.run_command("parent@example.com")
        self.assertFalse(
            self.parent.groups.filter(name="admin").exists())
