from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET

from .auth import require_api_key
from .models import Activity, Combo, Episode, Service, Stage, VocabularyItem
from .serializers import (
    activity_dict, combo_dict, episode_summary_dict, service_dict, stage_dict,
    vocabulary_dict,
)


def _list_response(items, version):
    return JsonResponse({"version": version, "count": len(items), "results": items})


@require_GET
@require_api_key
def stage_list(request):
    stages = Stage.objects.all()
    direction = request.GET.get("direction")
    if direction:
        stages = stages.filter(direction=direction)
    items = [stage_dict(s) for s in stages]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
def stage_detail(request, code):
    return JsonResponse(stage_dict(get_object_or_404(Stage, code=code)))


@require_GET
@require_api_key
def activity_list(request):
    activities = Activity.objects.prefetch_related("stages").all()
    stage = request.GET.get("stage")
    if stage:
        activities = activities.filter(stages__code=stage)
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
    items = [activity_dict(a) for a in activities.distinct()]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
def activity_detail(request, slug):
    activity = get_object_or_404(Activity.objects.prefetch_related("stages"), slug=slug)
    return JsonResponse(activity_dict(activity))


@require_GET
@require_api_key
def combo_list(request):
    combos = Combo.objects.prefetch_related("stages").all()
    stage = request.GET.get("stage")
    if stage:
        combos = combos.filter(stages__code=stage)
    items = [combo_dict(c) for c in combos.distinct()]
    return _list_response(items, items[0]["version"] if items else None)


@require_GET
@require_api_key
def combo_detail(request, slug):
    combo = get_object_or_404(Combo.objects.prefetch_related("stages"), slug=slug)
    return JsonResponse(combo_dict(combo))


@require_GET
@require_api_key
def service_list(request):
    items = [service_dict(s) for s in Service.objects.all()]
    return _list_response(items, items[0]["version"] if items else None)


# Published episodes are public reading material (US-024 B2, decided
# 2026-12-16): the browser player has no login and must not carry the
# family API key, which stays for Muse access and future writes.
# Draft and in-review episodes are never exposed here.
@require_GET
def episode_list(request):
    episodes = Episode.objects.filter(status=Episode.Status.PUBLISHED)
    items = [episode_summary_dict(e) for e in episodes]
    return _list_response(items, None)


@require_GET
def episode_script(request, slug):
    # The response body is the script document itself, in the player's
    # ScriptData shape. Unpublished episodes are not visible.
    episode = get_object_or_404(
        Episode, slug=slug, status=Episode.Status.PUBLISHED)
    return JsonResponse(episode.script)


@require_GET
@require_api_key
def vocabulary_list(request):
    items = VocabularyItem.objects.filter(status=VocabularyItem.Status.PUBLISHED)
    kind = request.GET.get("kind")
    if kind:
        if kind not in VocabularyItem.Kind.values:
            return JsonResponse({"error": f"unknown vocabulary kind: {kind}"}, status=400)
        items = items.filter(kind=kind)
    results = [vocabulary_dict(item) for item in items]
    return _list_response(results, None)
