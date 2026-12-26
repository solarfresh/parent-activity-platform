"""Write path for vocabulary, shared by seed import.

Situations are written through LearningSituationWriteSerializer
(see serializers.py), the one validated write path shared by seed
import and the future co-editing PUT/PATCH endpoint.
"""

import hashlib
import json

from .models import VocabularyItem


def content_hash_for(kind, name, data):
    """Hash of the fields that affect playback (A13 cache contract).

    Covers kind, name and data — the content a player consumes.
    Status is deliberately excluded: publishing or unpublishing an
    item changes who may read it, not what it plays, so it must not
    churn the content version clients cache against.
    """
    payload = json.dumps(
        {"kind": kind, "name": name, "data": data or {}},
        ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def upsert_vocabulary(kind, item_id, name, status, data=None, key=""):
    data = data or {}
    content_hash = content_hash_for(kind, name, data)
    item = VocabularyItem.objects.filter(id=item_id).first()
    if item is None:
        return VocabularyItem.objects.create(
            id=item_id, kind=kind, key=key, name=name, status=status,
            data=data, version=1, content_hash=content_hash)
    # A stored empty hash means the row predates hashing (migration
    # 0014): record the hash without bumping, so the first re-import
    # after the migration does not fake a content change.
    if item.content_hash and item.content_hash != content_hash:
        item.version += 1
    item.kind = kind
    item.key = key
    item.name = name
    item.status = status
    item.data = data
    item.content_hash = content_hash
    item.save()
    return item
