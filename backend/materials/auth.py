import hashlib
import secrets
from functools import wraps

from django.http import JsonResponse

from .models import ApiKey


def hash_key(raw_key):
    return hashlib.sha256(raw_key.encode()).hexdigest()


def create_api_key(name):
    raw_key = "pap_" + secrets.token_urlsafe(32)
    ApiKey.objects.create(name=name, key_hash=hash_key(raw_key))
    return raw_key


async def api_key_valid(request):
    # Views are async (ASGI, tracker T01), so the key check uses the
    # async ORM. DRF authentication is configured but not enabled yet
    # (tracker T02); this family API key check keeps its behavior
    # until the member-management milestone replaces it.
    header = request.headers.get("Authorization", "")
    raw_key = header[7:] if header.startswith("Bearer ") else ""
    return bool(raw_key) and await ApiKey.objects.filter(
        key_hash=hash_key(raw_key), is_active=True).aexists()


def require_api_key(view):
    @wraps(view)
    async def wrapper(request, *args, **kwargs):
        if not await api_key_valid(request):
            return JsonResponse({"error": "unauthorized"}, status=401)
        return await view(request, *args, **kwargs)
    return wrapper
