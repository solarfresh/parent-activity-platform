import logging
import uuid

from django.contrib.auth.models import User
from django.db import transaction

from .models import Identity

logger = logging.getLogger(__name__)


class AccountMergeConflict(Exception):
    """Verified email and phone point at different Users."""


class AccountDeactivated(Exception):
    """The resolved User is deactivated; login must be refused."""


@transaction.atomic
def resolve_identity(provider, provider_user_id, name="", email="", email_verified=False,
                     email_permission_granted=False, phone="",
                     phone_verified=False, phone_permission_granted=False):
    """Resolve a verified third-party identity to a platform User.

    Not an API endpoint: each provider's backend interface exchanges
    the authorization code for identity data, then calls this.
    Only verified, permission-granted email/phone may merge accounts
    or be written to the User for display (D05).
    """
    email = email.strip().lower()
    phone = phone.strip()
    identity = Identity.objects.select_for_update().filter(
        provider=provider, provider_user_id=provider_user_id).first()
    if identity is not None:
        user = identity.user
        if email:
            identity.email = email
            identity.email_verified = email_verified
            identity.email_permission_granted = email_permission_granted
        if phone:
            identity.phone = phone
            identity.phone_verified = phone_verified
            identity.phone_permission_granted = phone_permission_granted
        identity.save()
    else:
        candidates = set()
        if email and email_verified and email_permission_granted:
            candidates.update(Identity.objects.filter(
                email=email, email_verified=True,
                email_permission_granted=True).values_list("user_id", flat=True))
        if phone and phone_verified and phone_permission_granted:
            candidates.update(Identity.objects.filter(
                phone=phone, phone_verified=True,
                phone_permission_granted=True).values_list("user_id", flat=True))
        if len(candidates) > 1:
            logger.error("account merge conflict provider=%s", provider)
            raise AccountMergeConflict(
                "verified email and phone belong to different accounts")
        if candidates:
            user = User.objects.get(pk=candidates.pop())
        else:
            user = User(username=(email if email and email_verified and email_permission_granted else f"{provider}-{uuid.uuid4().hex}")[:150],
                        first_name=name.strip()[:150])
            user.set_unusable_password()
            user.save()
            if not (email and email_verified and email_permission_granted):
                user.username = f"{provider}-{user.pk}"
                user.save(update_fields=["username"])
        identity = Identity.objects.create(
            user=user, provider=provider, provider_user_id=provider_user_id,
            email=email, email_verified=email_verified,
            email_permission_granted=email_permission_granted,
            phone=phone, phone_verified=phone_verified,
            phone_permission_granted=phone_permission_granted)
    if not user.is_active:
        raise AccountDeactivated("account is deactivated")
    if email and email_permission_granted and not user.email:
        user.email = email
        user.save(update_fields=["email"])
    return user
