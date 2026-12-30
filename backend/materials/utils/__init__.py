"""Shared helpers for the materials app, grouped by topic module.

The import surface matches the former ``materials.utils`` module:
callers keep using ``from materials.utils import ...`` unchanged.
"""

from materials.utils.catalog import (
    content_hash_for,
    store_catalog_media,
    upsert_catalog_item,
)

__all__ = [
    "content_hash_for",
    "store_catalog_media",
    "upsert_catalog_item",
]
