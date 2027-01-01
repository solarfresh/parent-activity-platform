import uuid

from django.db import models


class Stage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    direction = models.CharField(max_length=8)
    direction_name = models.CharField(max_length=64)
    name = models.CharField(max_length=128)
    description = models.TextField()
    steps = models.JSONField(default=list)
    pass_evidence = models.TextField()
    approach = models.JSONField(default=list)
    observation = models.JSONField(default=dict)
    stuck_tip = models.TextField()
    sort_order = models.IntegerField(default=0)
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["sort_order", "name"]


class Activity(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    category = models.CharField(max_length=128)
    summary = models.TextField()
    skills = models.JSONField(default=list)
    stages = models.ManyToManyField(Stage, related_name="activities")
    difficulty_min = models.IntegerField()
    difficulty_max = models.IntegerField()
    variants = models.JSONField(default=list)
    common_practice = models.TextField()
    observation = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["name"]


class Combo(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    scenario = models.CharField(max_length=128)
    scenario_reason = models.TextField()
    stages = models.ManyToManyField(Stage, related_name="combos")
    difficulty_min = models.IntegerField()
    difficulty_max = models.IntegerField()
    steps = models.JSONField(default=list)
    pairing_tip = models.TextField()
    observation = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["name"]


class Service(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    activity_ids = models.JSONField(default=list)
    description = models.TextField()
    pairing = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["name"]



class LearningSituation(models.Model):
    """One learning situation: the teaching-content unit carrying its
    interactive-cartoon script document directly (no episode layer,
    US-043 D11). ``name`` is the situation shown in the picker and
    ``learning_goal`` the small label shown to parents; the goal may
    stay empty while drafting but publishing requires it (D12).

    Hybrid split decided 2026-12-16 (see the architecture design page,
    script and catalog data format): scenes, segments and derivations
    belong to this situation only, so they stay in the document; catalog
    shared across situations lives in CatalogItem and is referenced by
    its UUID id (ids are UUIDs so they cannot be guessed; human-readable
    text lives in name/title fields). ``revision`` guards future whole-document writes against
    silently overwriting a concurrent edit; ``format_version`` lets old
    situations keep being interpreted after the document shape evolves.
    """

    class Status(models.TextChoices):
        DRAFT = "draft", "草稿"
        IN_REVIEW = "inReview", "待審核"
        PUBLISHED = "published", "已發布"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    # Draft may be empty; publishing requires a goal (D12), enforced
    # on the seed/write path so parents never see a blank label.
    learning_goal = models.CharField(max_length=128, blank=True, default="")
    title = models.CharField(max_length=128)
    # Required with no default: a default would silently hide a missing
    # location on a future situation instead of failing loudly (B2b).
    location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="situations")
    # Invitation-card fields (US-068 D01): the situation is presented
    # as a card from a sender character with a representative prop and
    # an invitation sentence, drawn at the location's receiving point
    # (US-066). Nullable for now and never blocking seed import (D03);
    # publish-required validation waits for the script editor
    # (US-076). Kind correctness (sender is a character, prop is a
    # prop) is enforced with named errors on the seed/write path;
    # limit_choices_to documents the intent here. PROTECT so a
    # referenced sender/prop cannot be silently deleted.
    sender = models.ForeignKey(
        "CatalogItem", on_delete=models.PROTECT, null=True, blank=True,
        limit_choices_to={"kind": "character"},
        related_name="sent_situations")
    representative_prop = models.ForeignKey(
        "CatalogItem", on_delete=models.PROTECT, null=True, blank=True,
        limit_choices_to={"kind": "prop"},
        related_name="represented_situations")
    invitation_text = models.CharField(max_length=256, blank=True, default="")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)
    revision = models.PositiveIntegerField(default=1)
    format_version = models.CharField(max_length=16)
    script = models.JSONField(default=dict)
    sort_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "name"]


class CatalogItem(models.Model):
    """One catalog entry referenced by script documents by stable id.

    A single table with a ``kind`` column (word / prop / background /
    character / effect / action / stageMode / dialogue): a new catalog
    kind is a new kind value, not a new table. ``data`` holds
    kind-specific structured content (for props, the drawing-description
    object of backlog US-023 later). For dialogue items, ``data`` holds
    a ``dialogue`` object — ``speaker``, the UUID of the character item
    speaking, and ``text``, the line itself — and nothing else. Identity is the UUID primary key alone; two
    items that used to share a readable id under different kinds (the
    rabbit character and the rabbit prop picture) are distinct UUIDs.
    """

    class Kind(models.TextChoices):
        WORD = "word", "字"
        PROP = "prop", "道具"
        BACKGROUND = "background", "背景"
        CHARACTER = "character", "角色"
        EFFECT = "effect", "特效"
        ACTION = "action", "動作"
        STAGE_MODE = "stageMode", "舞台模式"
        DIALOGUE = "dialogue", "台詞"

    class Status(models.TextChoices):
        DRAFT = "draft", "草稿"
        IN_REVIEW = "inReview", "待審核"
        PUBLISHED = "published", "已發布"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Stable human-readable key (catalog key): the one
    # name other systems bind to (frontend picture registries key
    # on it). The UUID stays the internal identity scripts and
    # relations reference; the key is unique and never recycled.
    key = models.SlugField(max_length=128, unique=True)
    kind = models.CharField(max_length=16, choices=Kind.choices)
    name = models.CharField(max_length=128)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)
    # Prop definitions take effect only once published: content changes must
    # go through publishing and are picked up on the next load after
    # publishing; there is no mid-playback update mechanism — within a single
    # playback the definition stays fixed, state changes occur only inside
    # that playback and reset on replay, so no state continuation across a
    # mid-playback definition change needs to be handled. Revisit if a mid-
    # playback update mechanism is introduced (architecture issue A20-4).
    data = models.JSONField(default=dict)
    # Content version for the catalog cache contract (A13 / US-088):
    # starts at 1 and is bumped by the catalog write path only
    # when the content hash changes, never by hand. ``content_hash``
    # is the sha256 of the playback-affecting fields (kind, name,
    # data — see catalog.content_hash_for); status is excluded
    # because publication is a visibility rule, not content. An
    # empty hash means the row predates hashing; the write path
    # records the hash on first touch without bumping the version.
    version = models.PositiveIntegerField(default=1)
    content_hash = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["kind", "name"]


class CatalogMedia(models.Model):
    """One media file (picture or audio) attached to a catalog item
    under a name (US-097 media foundation).

    An item carries a set of named media: single-picture items use
    one fixed name, characters use one entry per pose name — the same
    mapping the frontend picture registries used, with the storage
    location moved to the backend (D04). ``file`` holds a
    content-addressed path (see materials.utils.store_catalog_media):
    the path embeds the sha256 of the file content, so a changed file
    gets a new URL and an unchanged file keeps its URL (D03, A13 D06).
    One row per (item, name); replacing the content updates the row.

    ``label`` is the media's own description — what this file is
    (a picture's alt text, an audio clip's spoken line) — in the
    nature of a column comment: it describes the media, pictures and
    audio alike, and it is optional, null when nobody wrote one
    (US-079 D08). It is deliberately not part of the item's
    content_hash: editing a description must not bump the item
    version or invalidate caches.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    catalog_item = models.ForeignKey(
        CatalogItem, on_delete=models.CASCADE, related_name="media_files")
    name = models.SlugField(max_length=128)
    # The path is assigned by store_catalog_media, never by the
    # field's own upload naming, so upload_to stays empty.
    file = models.FileField()
    content_hash = models.CharField(max_length=64)
    label = models.CharField(max_length=200, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["catalog_item", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["catalog_item", "name"],
                name="unique_catalog_media_name"),
        ]


class LearningSituationCatalogReference(models.Model):
    """Reference index: which catalog items a situation's script uses.

    Derived data extracted from the script document at import/write time;
    the document stays the single source of truth. It answers "which
    situations use the oven" and "who references this item" before deletion
    without scanning every document. Association references are extracted
    from the written document the same way; the association rows
    themselves live in LearningSituationAssociationMapping (A20-3).
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    situation = models.ForeignKey(LearningSituation, on_delete=models.CASCADE, related_name="catalog_references")
    catalog_item = models.ForeignKey(
        CatalogItem, on_delete=models.CASCADE, related_name="situation_references")

    class Meta:
        ordering = ["situation", "catalog_item"]
        constraints = [
            models.UniqueConstraint(fields=["situation", "catalog_item"], name="unique_situation_catalog_ref"),
        ]


class LearningSituationAssociationMapping(models.Model):
    """One slot assignment in a script's association mapping table
    (A20-3, storage redone by US-109 T05).

    An association is a relationship between a script and its
    props — the main prop a record hangs on and the member props
    placed into its slots — and ``slot`` / ``sort_order`` are the
    relationship's own attributes, so the relationship is stored
    as rows here rather than inside the script document: one row
    per slot. The write serializer splits the document's
    ``associations`` into these rows and stores the document
    without them; the script serializer assembles them back into
    the document shape on read, so the wire format never changes.

    Derived facts are never rows: which slot is the special one
    (the roof tip) derives from the table, and a half-built
    opening state derives from the blueprint plus the count
    placed. A member prop may fill several slots of one table,
    so no uniqueness constraint covers it. Both prop references
    are PROTECT — a prop in use by a blueprint cannot be silently
    deleted out from under it — and the kind restriction (both
    ends are props) is enforced with named errors on the write
    path; ``limit_choices_to`` only documents the intent.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    situation = models.ForeignKey(
        LearningSituation, on_delete=models.CASCADE,
        related_name="association_mappings")
    main_catalog_item = models.ForeignKey(
        "CatalogItem", on_delete=models.PROTECT,
        limit_choices_to={"kind": "prop"},
        related_name="association_mappings_as_main")
    slot = models.CharField(max_length=64)
    member_catalog_item = models.ForeignKey(
        "CatalogItem", on_delete=models.PROTECT,
        limit_choices_to={"kind": "prop"},
        related_name="association_mappings_as_member")
    sort_order = models.PositiveIntegerField()

    class Meta:
        ordering = ["situation", "main_catalog_item", "sort_order"]
        constraints = [
            models.UniqueConstraint(
                fields=["situation", "main_catalog_item", "slot"],
                name="unique_association_slot"),
            models.UniqueConstraint(
                fields=["situation", "main_catalog_item", "sort_order"],
                name="unique_association_sort_order"),
        ]


class Location(models.Model):
    """One place on the town map (Strawberry Town): home, park, later
    school/forest/shops. ``world_id`` is the town's UUID.

    Zones on the map are living places, not learning-goal categories;
    the learning goal belongs to the situation. Learning situations
    reference a location by its UUID id (B2); artwork stays a frontend
    registry concern, so no picture/coordinate fields here yet.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    world_id = models.UUIDField()
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]


class Event(models.Model):
    """One story event in the town world (Strawberry Town).

    A scene can hold several events; script continuity is triggered by
    whether an event has been unlocked, not by which option was picked
    (choices can be re-asked/replayed, so the option itself is not a
    stable record). Only event-id associations are recorded, with no
    personal information. ``world_id`` is the town's UUID, required
    with no default so a missing world fails loudly instead of being
    silently filled in.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    world_id = models.UUIDField()
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
