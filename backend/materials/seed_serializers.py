"""Seed-file validation as DRF serializers.

The four seed import commands used to validate inconsistently:
import_locations had no pre-validation at all, a missing top-level
section silently imported zero rows in three commands and raised a
raw KeyError in the fourth, the definition of an empty required
field differed per command, UUID checks covered different fields,
and a duplicate id inside one batch silently overwrote the earlier
item. DRF is already in the stack, so the shared mechanism lives in
a base serializer and each seed section subclasses it to declare its
fields (required, UUID, enum) instead of hand-writing checks.

The base owns only the mechanism: top-level shape (the seed data is
an object, the section exists and is a list, items are objects),
duplicate-id rejection, and turning the first validation problem
into a CommandError naming section, item, and field. Domain rules
stay with the commands: slice in-file references, situation
references against the DB, upsert field mapping, and defaults.

Script-document validation deliberately does not live here: it
collects every problem in one situation (see script_validation),
while seed validation stops at the first problem.
"""

from django.core.management.base import CommandError
from rest_framework import serializers

from .models import LearningSituation, VocabularyItem


class SeedItemSerializer(serializers.Serializer):
    """Base for one seed section's items.

    Subclasses set ``section`` (the top-level key in the seed file)
    and declare the item fields. ``id`` is declared here because
    every seed item is identified by a UUID; a readable or malformed
    id is a seed error reported by name instead of failing inside
    the ORM.
    """

    section = None
    id = serializers.UUIDField()

    @classmethod
    def section_items(cls, data):
        """Return the raw item list for this section.

        A missing section is an error, not an empty import: a typo'd
        section name in a seed file must fail loudly at startup
        instead of silently importing zero rows.
        """
        if not isinstance(data, dict):
            raise CommandError(
                f"seed data for section {cls.section!r} must be a "
                f"JSON object, got {type(data).__name__}")
        if cls.section not in data:
            raise CommandError(
                f"seed data missing required section: {cls.section}")
        items = data[cls.section]
        if not isinstance(items, list):
            raise CommandError(
                f"seed section {cls.section!r} must be a list, "
                f"got {type(items).__name__}")
        return items

    @classmethod
    def validate_item(cls, item, seen_ids=None, seen_keys=None):
        """Validate one raw item; return its validated values.

        Raises CommandError for the first problem found, naming the
        section, the item (by name/title/id when available), and the
        field. When ``seen_ids`` is given, a duplicate id within the
        batch is an error instead of silently overwriting the
        earlier item; the id is recorded on success.
        """
        if not isinstance(item, dict):
            raise CommandError(
                f"{cls.section} item must be a JSON object, "
                f"got {type(item).__name__}")
        serializer = cls(data=item)
        if not serializer.is_valid():
            field, errors = next(iter(serializer.errors.items()))
            label = item.get("name") or item.get("title") or item.get("id")
            raise CommandError(
                f"{cls.section} item {label!r} field {field!r}: "
                f"{errors[0]}")
        validated = dict(serializer.validated_data)
        if seen_ids is not None:
            if validated["id"] in seen_ids:
                raise CommandError(
                    f"{cls.section} item id is duplicated in the "
                    f"seed batch: {validated['id']}")
            seen_ids.add(validated["id"])
        if seen_keys is not None:
            if validated["key"] in seen_keys:
                raise CommandError(
                    f"{cls.section} item key is duplicated in the "
                    f"seed batch: {validated['key']}")
            seen_keys.add(validated["key"])
        return validated

    @classmethod
    def validate_section(cls, data):
        """Validate a whole section before anything is written."""
        seen_ids = set()
        return [cls.validate_item(item, seen_ids)
                for item in cls.section_items(data)]


# Text fields keep their authored whitespace (trim_whitespace=False);
# required-empty follows the slice definition: None / "" / [] are
# missing, 0 passes. List fields therefore set allow_empty=False.


class StageSeedSerializer(SeedItemSerializer):
    section = "stages"
    direction = serializers.CharField(max_length=8, trim_whitespace=False)
    direction_name = serializers.CharField(max_length=64, trim_whitespace=False)
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    description = serializers.CharField(trim_whitespace=False)
    steps = serializers.ListField(
        child=serializers.CharField(trim_whitespace=False), allow_empty=False)
    pass_evidence = serializers.CharField(trim_whitespace=False)
    approach = serializers.ListField(
        child=serializers.CharField(trim_whitespace=False), allow_empty=False)
    observation = serializers.DictField()
    stuck_tip = serializers.CharField(trim_whitespace=False)


class ActivitySeedSerializer(SeedItemSerializer):
    section = "activities"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    category = serializers.CharField(max_length=128, trim_whitespace=False)
    summary = serializers.CharField(trim_whitespace=False)
    skills = serializers.ListField(
        child=serializers.CharField(trim_whitespace=False), allow_empty=False)
    stage_ids = serializers.ListField(
        child=serializers.UUIDField(), allow_empty=False)
    difficulty_min = serializers.IntegerField()
    difficulty_max = serializers.IntegerField()
    variants = serializers.ListField(
        child=serializers.DictField(), allow_empty=False)
    common_practice = serializers.CharField(trim_whitespace=False)
    observation = serializers.CharField(trim_whitespace=False)


class ComboSeedSerializer(SeedItemSerializer):
    section = "combos"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    scenario = serializers.CharField(max_length=128, trim_whitespace=False)
    scenario_reason = serializers.CharField(trim_whitespace=False)
    stage_ids = serializers.ListField(
        child=serializers.UUIDField(), allow_empty=False)
    difficulty_min = serializers.IntegerField()
    difficulty_max = serializers.IntegerField()
    steps = serializers.ListField(
        child=serializers.DictField(), allow_empty=False)
    pairing_tip = serializers.CharField(trim_whitespace=False)
    observation = serializers.CharField(trim_whitespace=False)


class ServiceSeedSerializer(SeedItemSerializer):
    section = "services"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    activity_ids = serializers.ListField(
        child=serializers.UUIDField(), allow_empty=False)
    description = serializers.CharField(trim_whitespace=False)
    pairing = serializers.CharField(trim_whitespace=False)


class LocationSeedSerializer(SeedItemSerializer):
    section = "locations"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    # No default world: a missing world_id must fail loudly instead
    # of being silently filled in.
    world_id = serializers.UUIDField()
    sort_order = serializers.IntegerField(required=False, default=0)


class EventSeedSerializer(SeedItemSerializer):
    section = "events"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    world_id = serializers.UUIDField()
    sort_order = serializers.IntegerField(required=False, default=0)


class VocabularySeedSerializer(SeedItemSerializer):
    section = "vocabulary"
    key = serializers.SlugField(max_length=128)
    kind = serializers.ChoiceField(choices=VocabularyItem.Kind.values)
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    status = serializers.ChoiceField(
        choices=VocabularyItem.Status.values,
        required=False, default=VocabularyItem.Status.PUBLISHED)
    data = serializers.DictField(required=False, default=dict)


class LearningSituationSeedSerializer(SeedItemSerializer):
    section = "situations"
    name = serializers.CharField(max_length=128, trim_whitespace=False)
    # Draft may be empty; publishing requires a goal (D12).
    # Seed envelope keys are camelCase (T04c), like formatVersion.
    learningGoal = serializers.CharField(
        max_length=128, trim_whitespace=False,
        required=False, allow_blank=True, default="")
    title = serializers.CharField(max_length=128, trim_whitespace=False)
    sortOrder = serializers.IntegerField(required=False, default=0)
    # Required with no default, like the model FK: a missing
    # location is a seed error, never silently filled in.
    location = serializers.UUIDField()
    status = serializers.ChoiceField(
        choices=LearningSituation.Status.values,
        required=False, default=LearningSituation.Status.PUBLISHED)
    # The script document surface is camelCase (T04c); the old
    # snake_case key is not read as a fallback, so a stale document
    # fails naming formatVersion instead of importing under a
    # second naming set.
    # Invitation-card fields (US-068): optional and nullable for now
    # (D03), referenced by vocabulary UUID (D04). Existence and kind
    # are checked by LearningSituationWriteSerializer at write time,
    # where this batch's vocabulary is already in the DB.
    sender = serializers.UUIDField(
        required=False, allow_null=True, default=None)
    representativeProp = serializers.UUIDField(
        required=False, allow_null=True, default=None)
    invitationText = serializers.CharField(
        max_length=256, trim_whitespace=False,
        required=False, allow_blank=True, default="")
    formatVersion = serializers.CharField(max_length=16, trim_whitespace=False)
    # Only the document's shape (an object) is checked here; its
    # contents go through script_validation at write time.
    script = serializers.DictField()

    def validate(self, attrs):
        if (attrs.get("status") == LearningSituation.Status.PUBLISHED
                and not attrs.get("learningGoal")):
            raise serializers.ValidationError(
                {"learningGoal": "published situation requires a learning goal"})
        return attrs
