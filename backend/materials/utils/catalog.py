"""Write path for catalog, shared by seed import.

Situations are written through LearningSituationWriteSerializer
(see serializers.py), the one validated write path shared by seed
import and the future co-editing PUT/PATCH endpoint.
"""

import hashlib
import json

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage

from materials.models import CatalogItem, CatalogMedia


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


def upsert_catalog_item(kind, item_id, name, status, data=None, key=""):
    data = data or {}
    content_hash = content_hash_for(kind, name, data)
    item = CatalogItem.objects.filter(id=item_id).first()
    if item is None:
        return CatalogItem.objects.create(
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


def store_catalog_media(item, name, content, extension, label=None):
    """Store one media file for a catalog item under ``name``.

    The file is content-addressed: its storage path embeds the sha256
    of the content (``catalog/<item key>/<name>/<hash>.<ext>``), so
    the media URL changes exactly when the file content changes and
    never otherwise (US-097 D03). Storing the same content under the
    same name again is a no-op that returns the existing row; storing
    changed content updates the one row for (item, name) to the new
    path and leaves the old file on disk (cleanup is out of scope for
    the foundation). The write goes through Django's default storage
    directly — the FileField's own upload naming must not intervene,
    because the path has to be decided by the hash.

    ``label`` is the media's optional description (US-079 D08). A
    provided label is recorded with the row; re-storing the same
    content with a different label updates only the label, and
    storing changed content replaces the label with the one provided
    (None clears it). The label never feeds the item's content_hash.
    """
    ext = extension.strip().lstrip(".").lower()
    if not ext:
        raise ValueError("store_catalog_media requires a file extension")
    content_hash = hashlib.sha256(content).hexdigest()
    media = CatalogMedia.objects.filter(
        catalog_item=item, name=name).first()
    if media is not None and media.content_hash == content_hash:
        if label is not None and media.label != label:
            media.label = label
            media.save(update_fields=["label", "updated_at"])
        return media
    path = f"catalog/{item.key}/{name}/{content_hash}.{ext}"
    if not default_storage.exists(path):
        default_storage.save(path, ContentFile(content))
    if media is None:
        return CatalogMedia.objects.create(
            catalog_item=item, name=name, file=path,
            content_hash=content_hash, label=label)
    media.file = path
    media.content_hash = content_hash
    media.label = label
    media.save()
    return media
