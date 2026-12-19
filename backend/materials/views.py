import uuid

from django.http import JsonResponse
from django.shortcuts import aget_object_or_404
from django.views.decorators.http import require_GET

from .auth import require_api_key
from .models import (
    Activity, Combo, Episode, Location, Service, Stage, VocabularyItem,
)
from .serializers import (
    activity_dict, combo_dict, episode_summary_dict, location_dict, service_dict,
    stage_dict, vocabulary_dict,
)


# Views are async (ASGI, tracker T01): queryset iteration uses async
# iteration and detail lookups use aget_object_or_404, so no sync ORM
# call runs in the event loop. Serializers stay sync: they only read
# fields (and prefetched relations) already loaded by the view.


def _filter_by_stage(queryset, stage):
    # An unparseable stage id matches nothing rather than raising:
    # ids are UUIDs, anything else is simply not a stage.
    try:
        stage_id = uuid.UUID(stage)
    except (ValueError, AttributeError, TypeError):
        return queryset.none()
    return queryset.filter(stages__id=stage_id)


def _list_response(items, version):
    return JsonResponse({"version": version, "count": len(items), "results": items})


@require_GET
@require_api_key
async def stage_list(request):
    stages = Stage.objects.all()
    direction = request.GET.get("direction")
    if direction:
        stages = stages.filter(direction=direction)
    items = [stage_dict(s) async for s in stages]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
async def stage_detail(request, id):
    return JsonResponse(stage_dict(await aget_object_or_404(Stage, id=id)))


@require_GET
@require_api_key
async def activity_list(request):
    activities = Activity.objects.prefetch_related("stages").all()
    stage = request.GET.get("stage")
    if stage:
        activities = _filter_by_stage(activities, stage)
    category = request.GET.get("category")
    if category:
        activities = activities.filter(category=category)
    difficulty = request.GET.get("difficulty")
    if difficulty:
        try:
            level = int(difficulty)
        except ValueError:
            return JsonResponse({"error": "difficulty must be an integer"}, status=400)
        activities = activities.filter(difficulty_min__lte=level, difficulty_max__gte=level)
    items = [activity_dict(a) async for a in activities.distinct()]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
async def activity_detail(request, id):
    activity = await aget_object_or_404(Activity.objects.prefetch_related("stages"), id=id)
    return JsonResponse(activity_dict(activity))


@require_GET
@require_api_key
async def combo_list(request):
    combos = Combo.objects.prefetch_related("stages").all()
    stage = request.GET.get("stage")
    if stage:
        combos = _filter_by_stage(combos, stage)
    items = [combo_dict(c) async for c in combos.distinct()]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
async def combo_detail(request, id):
    combo = await aget_object_or_404(Combo.objects.prefetch_related("stages"), id=id)
    return JsonResponse(combo_dict(combo))


@require_GET
@require_api_key
async def service_list(request):
    items = [service_dict(s) async for s in Service.objects.all()]
    return _list_response(items, items[0]["version"] if items else None)


# Published episodes are public reading material (US-024 B2, decided
# 2026-12-16): the browser player has no login and must not carry the
# family API key, which stays for Muse access and future writes.
# Draft and in-review episodes are never exposed here.
@require_GET
async def episode_list(request):
    episodes = Episode.objects.filter(status=Episode.Status.PUBLISHED)
    items = [episode_summary_dict(e) async for e in episodes]
    return _list_response(items, None)


@require_GET
async def episode_script(request, id):
    # The response body is the script document itself, in the player's
    # ScriptData shape. Unpublished episodes are not visible.
    episode = await aget_object_or_404(
        Episode, id=id, status=Episode.Status.PUBLISHED)
    return JsonResponse(episode.script)


# Map places are public like published episodes: the town map is the
# first screen and the browser carries no family API key. Episodes at a
# place are fetched separately (option B) so the location list does not
# grow with every episode; only published episodes are exposed.
@require_GET
async def location_list(request):
    items = [location_dict(location) async for location in Location.objects.all()]
    return _list_response(items, None)


@require_GET
async def location_episodes(request, id):
    location = await aget_object_or_404(Location, id=id)
    episodes = Episode.objects.filter(
        location=location, status=Episode.Status.PUBLISHED)
    items = [episode_summary_dict(e) async for e in episodes]
    return _list_response(items, None)


@require_GET
@require_api_key
async def vocabulary_list(request):
    items = VocabularyItem.objects.filter(status=VocabularyItem.Status.PUBLISHED)
    kind = request.GET.get("kind")
    if kind:
        if kind not in VocabularyItem.Kind.values:
            return JsonResponse({"error": f"unknown vocabulary kind: {kind}"}, status=400)
        items = items.filter(kind=kind)
    results = [vocabulary_dict(item) async for item in items]
    return _list_response(results, None)
