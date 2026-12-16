def stage_dict(stage):
    return {
        "code": stage.code, "direction": stage.direction,
        "direction_name": stage.direction_name, "name": stage.name,
        "description": stage.description, "steps": stage.steps,
        "pass_evidence": stage.pass_evidence, "approach": stage.approach,
        "observation": stage.observation, "stuck_tip": stage.stuck_tip,
        "version": stage.version,
    }


def activity_dict(activity):
    return {
        "id": activity.slug, "name": activity.name, "category": activity.category,
        "summary": activity.summary, "skills": activity.skills,
        "stage_codes": sorted(s.code for s in activity.stages.all()),
        "difficulty": {"min": activity.difficulty_min, "max": activity.difficulty_max},
        "variants": activity.variants, "common_practice": activity.common_practice,
        "observation": activity.observation, "version": activity.version,
    }


def combo_dict(combo):
    return {
        "id": combo.slug, "name": combo.name, "scenario": combo.scenario,
        "scenario_reason": combo.scenario_reason,
        "stage_codes": sorted(s.code for s in combo.stages.all()),
        "difficulty": {"min": combo.difficulty_min, "max": combo.difficulty_max},
        "steps": combo.steps, "pairing_tip": combo.pairing_tip,
        "observation": combo.observation, "version": combo.version,
    }


def service_dict(service):
    return {
        "id": service.slug, "name": service.name,
        "activity_ids": service.activity_slugs,
        "description": service.description, "pairing": service.pairing,
        "version": service.version,
    }


def episode_summary_dict(episode):
    return {
        "id": episode.slug, "title": episode.title, "status": episode.status,
        "revision": episode.revision, "format_version": episode.format_version,
    }


def vocabulary_dict(item):
    return {
        "kind": item.kind, "id": item.vocab_id, "name": item.name,
        "status": item.status, "data": item.data,
    }
