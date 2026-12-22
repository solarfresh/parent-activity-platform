"""Promote an existing account to platform admin (US-054).

Bootstrap path for the first admin: the admin page cannot create
the first admin because nobody can enter it yet. Only someone with
server access can run this, so it adds no new privilege boundary.
Later admin changes go through the admin page (US-055); this
command stays as the rescue path if every admin is deactivated.
"""

import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand, CommandError

from iam.permissions import ROLE_ADMIN

logger = logging.getLogger(__name__)
User = get_user_model()


class Command(BaseCommand):
    help = (
        "Add an existing account (created by Google login) to the "
        "admin group, by email. Creates no account or password."
    )

    def add_arguments(self, parser):
        parser.add_argument("email")

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            raise CommandError(
                f"no account with email {email}; "
                "log in once with Google first, then re-run"
            )
        if not user.is_active:
            raise CommandError(
                f"account {email} is deactivated; "
                "promoting it would not grant access"
            )
        try:
            admin_group = Group.objects.get(name=ROLE_ADMIN)
        except Group.DoesNotExist:
            raise CommandError(
                f"group {ROLE_ADMIN!r} does not exist; run migrate first"
            ) from None
        if user.groups.filter(pk=admin_group.pk).exists():
            self.stdout.write(f"{email} is already an admin")
            return
        user.groups.add(admin_group)
        logger.info("promote_admin: %s added to admin group", email)
        self.stdout.write(f"{email} is now an admin")
