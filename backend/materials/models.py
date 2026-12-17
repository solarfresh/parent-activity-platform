import uuid

from django.db import models


class Stage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=8, unique=True)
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
        ordering = ["sort_order", "code"]


class Activity(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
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
    slug = models.SlugField(unique=True)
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
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=128)
    activity_slugs = models.JSONField(default=list)
    description = models.TextField()
    pairing = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["name"]


class ApiKey(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=128)
    key_hash = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Episode(models.Model):
    """One interactive-cartoon episode: metadata columns plus the whole
    script document (the player's ScriptData shape) as JSON.

    Hybrid split decided 2026-12-16 (see the architecture design page,
    script and vocabulary data format): scenes, segments and derivations
    belong to this episode only, so they stay in the document; vocabulary
    shared across episodes lives in VocabularyItem and is referenced by
    stable id. ``revision`` guards future whole-document writes against
    silently overwriting a concurrent edit; ``format_version`` lets old
    episodes keep being interpreted after the document shape evolves.
    """

    class Status(models.TextChoices):
        DRAFT = "draft", "草稿"
        IN_REVIEW = "in_review", "待審核"
        PUBLISHED = "published", "已發布"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=128)
    # Required with no default: a default would silently hide a missing
    # location on a future episode instead of failing loudly (B2b).
    location = models.ForeignKey(
        "Location", on_delete=models.PROTECT, related_name="episodes")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)
    revision = models.PositiveIntegerField(default=1)
    format_version = models.CharField(max_length=16)
    script = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]


class VocabularyItem(models.Model):
    """One vocabulary entry referenced by script documents by stable id.

    A single table with a ``kind`` column (word / prop / background /
    character / effect / action / stage_mode): a new vocabulary kind is a
    new kind value, not a new table. ``data`` holds kind-specific
    structured content (for props, the drawing-description object of
    backlog US-023 later). ``vocab_id`` plus ``kind`` is unique; the same
    id may exist under different kinds (e.g. "rabbit" the character and
    "rabbit" the prop picture).
    """

    class Kind(models.TextChoices):
        WORD = "word", "字"
        PROP = "prop", "道具"
        BACKGROUND = "background", "背景"
        CHARACTER = "character", "角色"
        EFFECT = "effect", "特效"
        ACTION = "action", "動作"
        STAGE_MODE = "stage_mode", "舞台模式"

    class Status(models.TextChoices):
        DRAFT = "draft", "草稿"
        IN_REVIEW = "in_review", "待審核"
        PUBLISHED = "published", "已發布"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kind = models.CharField(max_length=16, choices=Kind.choices)
    vocab_id = models.CharField(max_length=64)
    name = models.CharField(max_length=128)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["kind", "vocab_id"]
        constraints = [
            models.UniqueConstraint(fields=["kind", "vocab_id"], name="unique_vocabulary_kind_id"),
        ]


class EpisodeVocabularyReference(models.Model):
    """Reference index: which vocabulary items an episode's script uses.

    Derived data extracted from the script document at import/write time;
    the document stays the single source of truth. It answers "which
    episodes use the oven" and "who references this item" before deletion
    without scanning every document.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    episode = models.ForeignKey(Episode, on_delete=models.CASCADE, related_name="vocabulary_references")
    vocabulary = models.ForeignKey(
        VocabularyItem, on_delete=models.CASCADE, related_name="episode_references")

    class Meta:
        ordering = ["episode", "vocabulary"]
        constraints = [
            models.UniqueConstraint(fields=["episode", "vocabulary"], name="unique_episode_vocabulary_ref"),
        ]


class Location(models.Model):
    """One place on the town map (Strawberry Town, world_id
    ``strawberry-town``): home, park, later school/forest/shops.

    Zones on the map are living places, not learning-goal categories;
    ``learning_goal`` is the small label shown to parents. Episodes will
    reference a location by slug (B2); artwork stays a frontend registry
    concern, so no picture/coordinate fields here yet.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=128)
    world_id = models.CharField(max_length=64)
    learning_goal = models.CharField(max_length=128)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "slug"]
