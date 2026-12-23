"""Write path for vocabulary, shared by seed import.

Situations are written through LearningSituationWriteSerializer
(see serializers.py), the one validated write path shared by seed
import and the future co-editing PUT/PATCH endpoint.
"""

from .models import VocabularyItem


def upsert_vocabulary(kind, item_id, name, status, data=None, key=""):
    item, _ = VocabularyItem.objects.update_or_create(
        id=item_id,
        defaults={"kind": kind, "key": key, "name": name,
                  "status": status, "data": data or {}})
    return item
