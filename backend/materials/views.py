from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET

from .auth import require_api_key
from .models import Activity, Combo, Service, Stage
from .serializers import activity_dict, combo_dict, service_dict, stage_dict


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
