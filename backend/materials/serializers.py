# API output keys are camelCase (T04a, optimization review 2026-12-18
# candidate 4): the whole API surface uses one naming set, matching the
# frontend interfaces. Database columns and the non-script seed files
# stay snake_case internally; the script document surface (seed
# envelope formatVersion, vocabulary kind stageMode, status inReview)
# was renamed to camelCase in T04c, so values passed through here
# already use the same set. Each serializer writes
# its camelCase keys explicitly (option A) rather than running a generic
# conversion, so the API shape is readable at the serializer.
#
# Serializers are DRF Serializer classes (tracker T02). They stay
# sync: they only read fields (and prefetched relations) already
# loaded by the async views, so no ORM query runs inside them.

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers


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


class LocationSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    worldId = serializers.UUIDField(source="world_id")
    sortOrder = serializers.IntegerField(source="sort_order")
    publishedSituationCount = serializers.IntegerField(
        source="published_situation_count")


class VocabularySerializer(serializers.Serializer):
    kind = serializers.CharField()
    id = serializers.UUIDField()
    name = serializers.CharField()
    status = serializers.CharField()
    data = serializers.JSONField()
