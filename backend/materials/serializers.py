def stage_dict(stage):
    return {
        "id": str(stage.id), "direction": stage.direction,
        "direction_name": stage.direction_name, "name": stage.name,
        "description": stage.description, "steps": stage.steps,
        "pass_evidence": stage.pass_evidence, "approach": stage.approach,
        "observation": stage.observation, "stuck_tip": stage.stuck_tip,
        "version": stage.version,
    }


def activity_dict(activity):
    return {
        "id": str(activity.id), "name": activity.name, "category": activity.category,
        "summary": activity.summary, "skills": activity.skills,
        "stage_ids": sorted(str(s.id) for s in activity.stages.all()),
        "difficulty": {"min": activity.difficulty_min, "max": activity.difficulty_max},
        "variants": activity.variants, "common_practice": activity.common_practice,
        "observation": activity.observation, "version": activity.version,
    }


def combo_dict(combo):
    return {
        "id": str(combo.id), "name": combo.name, "scenario": combo.scenario,
        "scenario_reason": combo.scenario_reason,
        "stage_ids": sorted(str(s.id) for s in combo.stages.all()),
        "difficulty": {"min": combo.difficulty_min, "max": combo.difficulty_max},
        "steps": combo.steps, "pairing_tip": combo.pairing_tip,
        "observation": combo.observation, "version": combo.version,
    }


def service_dict(service):
    return {
        "id": str(service.id), "name": service.name,
        "activity_ids": service.activity_ids,
        "description": service.description, "pairing": service.pairing,
        "version": service.version,
    }


def episode_summary_dict(episode):
    return {
        "id": str(episode.id), "title": episode.title, "status": episode.status,
        "location_id": str(episode.location_id),
        "revision": episode.revision, "format_version": episode.format_version,
    }


def location_dict(location):
    return {
        "id": str(location.id), "name": location.name,
        "world_id": str(location.world_id),
        "learning_goal": location.learning_goal,
        "sort_order": location.sort_order,
    }


def vocabulary_dict(item):
    return {
        "kind": item.kind, "id": str(item.id), "name": item.name,
        "status": item.status, "data": item.data,
    }
