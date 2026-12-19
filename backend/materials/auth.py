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


def require_api_key(view):
    # Views are async (ASGI, tracker T01), so the key check uses the
    # async ORM and awaits the wrapped view.
    @wraps(view)
    async def wrapper(request, *args, **kwargs):
        header = request.headers.get("Authorization", "")
        raw_key = header[7:] if header.startswith("Bearer ") else ""
        if not raw_key or not await ApiKey.objects.filter(
                key_hash=hash_key(raw_key), is_active=True).aexists():
            return JsonResponse({"error": "unauthorized"}, status=401)
        return await view(request, *args, **kwargs)
    return wrapper
