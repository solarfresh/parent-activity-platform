# API output keys are camelCase (T04a, optimization review 2026-12-18
# candidate 4): the whole API surface uses one naming set, matching the
# frontend interfaces. Database columns and the non-script seed files
# stay snake_case internally; the script document surface (seed
# envelope formatVersion, catalog kind stageMode, status inReview)
# was renamed to camelCase in T04c, so values passed through here
# already use the same set. Each serializer writes
# its camelCase keys explicitly (option A) rather than running a generic
# conversion, so the API shape is readable at the serializer.
#
# Serializers are DRF Serializer classes (tracker T02). Output
# serializers stay sync: they only read fields (and prefetched
# relations) already loaded by the async views, so no ORM query
# runs inside them. The one write serializer at the bottom is the
# exception: it validates references against the DB and saves, so
# async callers run it through sync_to_async.

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import (
    Event,
    LearningSituation,
    LearningSituationAssociationMapping,
    LearningSituationCatalogReference,
    Location,
    CatalogItem,
)
from .script_validation import ScriptValidationError, validate_script_document


def _renamed(mapping, renames):
    # Nested JSON content (stage observation, activity variants, combo
    # steps) is stored with snake_case keys and passed through here;
    # rename the known keys and keep any others untouched.
    if not isinstance(mapping, dict):
        return mapping
    return {renames.get(key, key): value for key, value in mapping.items()}


class StageSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    direction = serializers.CharField()
    directionName = serializers.CharField(source="direction_name")
    name = serializers.CharField()
    description = serializers.CharField()
    steps = serializers.JSONField()
    passEvidence = serializers.CharField(source="pass_evidence")
    approach = serializers.JSONField()
    observation = serializers.SerializerMethodField()
    stuckTip = serializers.CharField(source="stuck_tip")
    version = serializers.CharField()

    @extend_schema_field(serializers.JSONField)
    def get_observation(self, stage):
        return _renamed(stage.observation, {"pass_criteria": "passCriteria"})


class ActivitySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    category = serializers.CharField()
    summary = serializers.CharField()
    skills = serializers.JSONField()
    stageIds = serializers.SerializerMethodField()
    difficulty = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    commonPractice = serializers.CharField(source="common_practice")
    observation = serializers.CharField()
    version = serializers.CharField()

    @extend_schema_field(serializers.ListField(child=serializers.UUIDField()))
    def get_stageIds(self, activity):
        return sorted(str(s.id) for s in activity.stages.all())

    @extend_schema_field(serializers.DictField(child=serializers.IntegerField()))
    def get_difficulty(self, activity):
        return {"min": activity.difficulty_min, "max": activity.difficulty_max}

    @extend_schema_field(serializers.JSONField)
    def get_variants(self, activity):
        return [
            _renamed(variant, {"stage_code": "stageCode", "stage_name": "stageName"})
            for variant in activity.variants
        ]


class ComboSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    scenario = serializers.CharField()
    scenarioReason = serializers.CharField(source="scenario_reason")
    stageIds = serializers.SerializerMethodField()
    difficulty = serializers.SerializerMethodField()
    steps = serializers.SerializerMethodField()
    pairingTip = serializers.CharField(source="pairing_tip")
    observation = serializers.CharField()
    version = serializers.CharField()

    @extend_schema_field(serializers.ListField(child=serializers.UUIDField()))
    def get_stageIds(self, combo):
        return sorted(str(s.id) for s in combo.stages.all())

    @extend_schema_field(serializers.DictField(child=serializers.IntegerField()))
    def get_difficulty(self, combo):
        return {"min": combo.difficulty_min, "max": combo.difficulty_max}

    @extend_schema_field(serializers.JSONField)
    def get_steps(self, combo):
        return [
            _renamed(step, {"activity_name": "activityName", "activity_id": "activityId"})
            for step in combo.steps
        ]


class ServiceSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    activityIds = serializers.JSONField(source="activity_ids")
    description = serializers.CharField()
    pairing = serializers.CharField()
    version = serializers.CharField()


class LearningSituationSummarySerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    learningGoal = serializers.CharField(source="learning_goal")
    title = serializers.CharField()
    status = serializers.CharField()
    locationId = serializers.UUIDField(source="location_id")
    revision = serializers.IntegerField()
    formatVersion = serializers.CharField(source="format_version")
    # Invitation-card fields (US-068): ids only, explicit null when
    # the situation has no card yet, so "no sender" cannot be
    # mistaken for a valid id.
    senderId = serializers.UUIDField(source="sender_id", allow_null=True)
    representativePropId = serializers.UUIDField(
        source="representative_prop_id", allow_null=True)
    invitationText = serializers.CharField(source="invitation_text")


class LearningSituationScriptSerializer(serializers.Serializer):
    """Response shape for one situation's script: the stored document
    itself, plus the catalog manifest derived from the reference index
    (A13, US-088 T04) — every catalog key the script references, with
    each item's current version, so the loading layer can fetch by key
    and compare versions per key.

    The document's top-level keys vary by document (derivations,
    presentation, …) and pass through untouched; only the manifest is
    added, and it is response-only — never written back into the stored
    document. The view prefetches the reference index
    (``catalog_references`` with ``catalog_item``, ordered by key);
    per the output-serializer convention at the top of this file, this
    serializer only reads that prefetched relation.

    Associations are the one part not stored in the document
    (A20-3 / US-109 T05): they live in association mapping rows,
    and this serializer assembles them back into the document's
    ``associations`` shape, so the response is the document the
    writer sent, associations included.
    """

    manifest = serializers.SerializerMethodField()

    @extend_schema_field({
        "type": "object",
        "properties": {
            "catalog": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "key": {"type": "string"},
                        "version": {"type": "integer"},
                    },
                    "required": ["key", "version"],
                },
            },
        },
        "required": ["catalog"],
    })
    def get_manifest(self, situation):
        return {"catalog": [
            {"key": reference.catalog_item.key,
             "version": reference.catalog_item.version}
            for reference in situation.catalog_references.all()]}

    def to_representation(self, instance):
        document = dict(instance.script)
        mappings = instance.association_mappings.all()
        if mappings:
            associations = {}
            for row in mappings:
                record = associations.setdefault(
                    str(row.main_catalog_item_id), {"mapping": []})
                record["mapping"].append({
                    "slot": row.slot,
                    "propId": str(row.member_catalog_item_id),
                    "order": row.sort_order,
                })
            document["associations"] = associations
        document["manifest"] = self.get_manifest(instance)
        return document


class LearningSituationWriteSerializer(serializers.ModelSerializer):
    """The one validated write path for a whole situation document.

    Seed import feeds it the validated seed item today; the future
    co-editing endpoint reuses it for PUT (full) and PATCH
    (``partial=True``) and only adds a view and permissions, so
    validation never exists in two places. Input keys are camelCase,
    the same naming set as the API output and the seed envelope.

    ``sender`` and ``representativeProp`` resolve through
    kind-filtered querysets, so an unknown id and a wrong-kind id
    are both rejected naming the field. Saving bumps ``revision``
    only when content actually changed, so a later whole-document
    write can detect a concurrent edit by revision mismatch instead
    of silently overwriting it, and keeps the derived catalog
    reference index in sync with the script.
    """

    name = serializers.CharField(max_length=128, trim_whitespace=False)
    title = serializers.CharField(max_length=128, trim_whitespace=False)
    # Card-face limits (US-066 D10/T12, owner scene trial
    # 2026-12-23): goal is the card title (5), invitation fits
    # three lines on the card (19). Over-limit writes fail loudly.
    learningGoal = serializers.CharField(
        source="learning_goal", max_length=5, trim_whitespace=False,
        required=False, allow_blank=True, default="")
    location = serializers.PrimaryKeyRelatedField(
        queryset=Location.objects.all())
    formatVersion = serializers.CharField(
        source="format_version", max_length=16, trim_whitespace=False)
    script = serializers.DictField()
    sortOrder = serializers.IntegerField(
        source="sort_order", required=False, default=0)
    sender = serializers.PrimaryKeyRelatedField(
        queryset=CatalogItem.objects.filter(
            kind=CatalogItem.Kind.CHARACTER),
        required=False, allow_null=True, default=None)
    representativeProp = serializers.PrimaryKeyRelatedField(
        source="representative_prop",
        queryset=CatalogItem.objects.filter(
            kind=CatalogItem.Kind.PROP),
        required=False, allow_null=True, default=None)
    invitationText = serializers.CharField(
        source="invitation_text", max_length=19, trim_whitespace=False,
        required=False, allow_blank=True, default="")

    class Meta:
        model = LearningSituation
        fields = [
            "name", "learningGoal", "title", "location", "status",
            "formatVersion", "script", "sortOrder",
            "sender", "representativeProp", "invitationText",
        ]

    def validate(self, attrs):
        # Cross-field rules see the merged document: on PATCH the
        # fields not sent keep their stored values.
        def merged(field):
            if field in attrs:
                return attrs[field]
            return getattr(self.instance, field, None)

        if (merged("status") == LearningSituation.Status.PUBLISHED
                and not merged("learning_goal")):
            raise serializers.ValidationError(
                {"learningGoal":
                 "published situation requires a learning goal"})
        self._references = None
        self._catalog = None
        # Associations travel with the submitted document but are not
        # stored in it (A20-3 / US-109 T05): save() splits them into
        # association mapping rows. Only a write that submits a script
        # re-splits them; a PATCH without a script leaves the rows and
        # the stored document alone.
        self._script_submitted = "script" in attrs
        self._associations = None
        if self._script_submitted:
            document = merged("script")
            if isinstance(document, dict):
                self._associations = document.get("associations")
        if "script" in attrs or "format_version" in attrs:
            catalog = {(item.kind, str(item.id)): item
                          for item in CatalogItem.objects.all()}
            try:
                self._references = validate_script_document(
                    merged("script"), merged("format_version"),
                    set(catalog),
                    {str(event_id) for event_id in
                     Event.objects.values_list("id", flat=True)})
            except ScriptValidationError as error:
                raise serializers.ValidationError(
                    {"script": str(error)}) from error
            self._catalog = catalog
        return attrs

    def save(self, **kwargs):
        # ``id`` is accepted for seed import, which writes rows under
        # the seed file's UUIDs; an update keeps its existing id.
        situation_id = kwargs.pop("id", None)
        if self._script_submitted and self._associations is not None:
            # The stored document never carries associations; the
            # rows below are their storage (A20-3 / US-109 T05).
            self.validated_data["script"] = {
                key: value
                for key, value in self.validated_data["script"].items()
                if key != "associations"}
        with transaction.atomic():
            if self.instance is None:
                if situation_id is not None:
                    self.validated_data["id"] = situation_id
                situation = super().save(**kwargs)
            else:
                changed = any(
                    getattr(self.instance, field) != value
                    for field, value in self.validated_data.items())
                situation = super().save(**kwargs)
                if changed:
                    situation.revision += 1
                    situation.save(update_fields=["revision", "updated_at"])
            if self._references is not None:
                LearningSituationCatalogReference.objects.filter(
                    situation=situation).exclude(
                    catalog_item__in=[self._catalog[key]
                                    for key in self._references]).delete()
                for key in self._references:
                    LearningSituationCatalogReference.objects.get_or_create(
                        situation=situation,
                        catalog_item=self._catalog[key])
            if self._script_submitted:
                # Rebuild this situation's association rows from the
                # submitted document (validation has already checked
                # the shape and resolved every reference against
                # self._catalog). A document without associations
                # clears the rows: the document is the input truth.
                LearningSituationAssociationMapping.objects.filter(
                    situation=situation).delete()
                for main_id, record in (self._associations or {}).items():
                    main_item = self._catalog[("prop", main_id)]
                    for entry in record["mapping"]:
                        LearningSituationAssociationMapping.objects.create(
                            situation=situation,
                            main_catalog_item=main_item,
                            slot=entry["slot"],
                            member_catalog_item=self._catalog[
                                ("prop", entry["propId"])],
                            sort_order=entry["order"])
        return situation


class LocationSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    worldId = serializers.UUIDField(source="world_id")
    sortOrder = serializers.IntegerField(source="sort_order")
    publishedSituationCount = serializers.IntegerField(
        source="published_situation_count")


class CatalogMediaValueSerializer(serializers.Serializer):
    """One media entry in the catalog response (US-079 D08): the
    file URL plus the media's optional label (null when none)."""

    url = serializers.CharField()
    label = serializers.CharField(allow_null=True)


class CatalogSerializer(serializers.Serializer):
    kind = serializers.CharField()
    id = serializers.UUIDField()
    key = serializers.CharField()
    name = serializers.CharField()
    status = serializers.CharField()
    data = serializers.JSONField()
    # The item's content version (A13 / US-088): every response
    # carries it, in keys mode and in the full list alike (US-088
    # D12 — the field changes nothing for the full list's current
    # consumers, so there is no second serializer shape for it).
    # The per-key version comparison itself belongs to the loading
    # layer, which reads versions from the script manifest and
    # from keys-mode responses.
    version = serializers.IntegerField()
    media = serializers.SerializerMethodField()

    @extend_schema_field(
        serializers.DictField(child=CatalogMediaValueSerializer()))
    def get_media(self, item):
        # Media by name (US-097 T05, shape extended by US-079 D08):
        # each value carries the file URL and its label. The path is
        # content-addressed, so the URL itself carries the version
        # (a changed file is a different URL). The label is the
        # media's optional description, null when none was recorded.
        # The view prefetches ``media_files``; per the
        # output-serializer convention this only reads that
        # prefetched relation. Items without media get an empty
        # object, never a missing field.
        return {media.name: {"url": media.file.url, "label": media.label}
                for media in item.media_files.all()}
