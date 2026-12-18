# API output keys are camelCase (T04a, optimization review 2026-12-18
# candidate 4): the whole API surface uses one naming set, matching the
# frontend interfaces. Database columns and the non-script seed files
# stay snake_case internally; the script document surface (seed
# envelope formatVersion, vocabulary kind stageMode, status inReview)
# was renamed to camelCase in T04c, so values passed through here
# already use the same set. Each serializer writes
# its camelCase keys explicitly (option A) rather than running a generic
# conversion, so the API shape is readable at the serializer.


def _renamed(mapping, renames):
    # Nested JSON content (stage observation, activity variants, combo
    # steps) is stored with snake_case keys and passed through here;
    # rename the known keys and keep any others untouched.
    if not isinstance(mapping, dict):
        return mapping
    return {renames.get(key, key): value for key, value in mapping.items()}


def stage_dict(stage):
    return {
        "id": str(stage.id), "direction": stage.direction,
        "directionName": stage.direction_name, "name": stage.name,
        "description": stage.description, "steps": stage.steps,
        "passEvidence": stage.pass_evidence, "approach": stage.approach,
        "observation": _renamed(stage.observation, {"pass_criteria": "passCriteria"}),
        "stuckTip": stage.stuck_tip,
        "version": stage.version,
    }


def activity_dict(activity):
    return {
        "id": str(activity.id), "name": activity.name, "category": activity.category,
        "summary": activity.summary, "skills": activity.skills,
        "stageIds": sorted(str(s.id) for s in activity.stages.all()),
        "difficulty": {"min": activity.difficulty_min, "max": activity.difficulty_max},
        "variants": [
            _renamed(variant, {"stage_code": "stageCode", "stage_name": "stageName"})
            for variant in activity.variants
        ],
        "commonPractice": activity.common_practice,
        "observation": activity.observation, "version": activity.version,
    }


def combo_dict(combo):
    return {
        "id": str(combo.id), "name": combo.name, "scenario": combo.scenario,
        "scenarioReason": combo.scenario_reason,
        "stageIds": sorted(str(s.id) for s in combo.stages.all()),
        "difficulty": {"min": combo.difficulty_min, "max": combo.difficulty_max},
        "steps": [
            _renamed(step, {"activity_name": "activityName", "activity_id": "activityId"})
            for step in combo.steps
        ],
        "pairingTip": combo.pairing_tip,
        "observation": combo.observation, "version": combo.version,
    }


def service_dict(service):
    return {
        "id": str(service.id), "name": service.name,
        "activityIds": service.activity_ids,
        "description": service.description, "pairing": service.pairing,
        "version": service.version,
    }


def episode_summary_dict(episode):
    return {
        "id": str(episode.id), "title": episode.title, "status": episode.status,
        "locationId": str(episode.location_id),
        "revision": episode.revision, "formatVersion": episode.format_version,
    }


def location_dict(location):
    return {
        "id": str(location.id), "name": location.name,
        "worldId": str(location.world_id),
        "learningGoal": location.learning_goal,
        "sortOrder": location.sort_order,
    }


def vocabulary_dict(item):
    return {
        "kind": item.kind, "id": str(item.id), "name": item.name,
        "status": item.status, "data": item.data,
    }
