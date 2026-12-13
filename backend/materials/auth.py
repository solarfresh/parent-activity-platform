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
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        header = request.headers.get("Authorization", "")
        raw_key = header[7:] if header.startswith("Bearer ") else ""
        if not raw_key or not ApiKey.objects.filter(key_hash=hash_key(raw_key), is_active=True).exists():
            return JsonResponse({"error": "unauthorized"}, status=401)
        return view(request, *args, **kwargs)
    return wrapper
