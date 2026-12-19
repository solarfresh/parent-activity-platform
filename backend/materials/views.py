import uuid

from adrf.views import APIView
from django.http import JsonResponse
from django.shortcuts import aget_object_or_404
from rest_framework.response import Response

from .auth import api_key_valid
from .models import (
    Activity, Combo, Episode, Location, Service, Stage, VocabularyItem,
)
from .serializers import (
    ActivitySerializer, ComboSerializer, EpisodeSummarySerializer,
    LocationSerializer, ServiceSerializer, StageSerializer,
    VocabularySerializer,
)


# Views are adrf async APIViews (tracker T02, on the ASGI base from
# T01): queryset iteration uses async iteration and detail lookups use
# aget_object_or_404, so no sync ORM call runs in the event loop.
# DRF serializers stay sync: they only read fields (and prefetched
# relations) already loaded by the view. DRF authentication and
# permissions are configured in settings but not enabled yet; the
# family API key check below and the public-read endpoints keep
# their current behavior until the member-management milestone.


class ApiKeyAPIView(APIView):
    """APIView gated by the family API key, as before DRF."""

    async def async_dispatch(self, request, *args, **kwargs):
        if not await api_key_valid(request):
            return JsonResponse({"error": "unauthorized"}, status=401)
        return await super().async_dispatch(request, *args, **kwargs)


def _filter_by_stage(queryset, stage):
    # An unparseable stage id matches nothing rather than raising:
    # ids are UUIDs, anything else is simply not a stage.
    try:
        stage_id = uuid.UUID(stage)
    except (ValueError, AttributeError, TypeError):
        return queryset.none()
    return queryset.filter(stages__id=stage_id)


def _list_response(items, version):
    return Response({"version": version, "count": len(items), "results": items})


async def _serialize(serializer_class, queryset):
    return [serializer_class(item).data async for item in queryset]


class StageListView(ApiKeyAPIView):
    async def get(self, request):
        stages = Stage.objects.all()
        direction = request.query_params.get("direction")
        if direction:
            stages = stages.filter(direction=direction)
        items = await _serialize(StageSerializer, stages)
        return _list_response(items, items[0]["version"] if items else None)


class StageDetailView(ApiKeyAPIView):
    async def get(self, request, id):
        stage = await aget_object_or_404(Stage, id=id)
        return Response(StageSerializer(stage).data)


class ActivityListView(ApiKeyAPIView):
    async def get(self, request):
        activities = Activity.objects.prefetch_related("stages").all()
        stage = request.query_params.get("stage")
        if stage:
            activities = _filter_by_stage(activities, stage)
        category = request.query_params.get("category")
        if category:
            activities = activities.filter(category=category)
        difficulty = request.query_params.get("difficulty")
        if difficulty:
            try:
                level = int(difficulty)
            except ValueError:
                return Response(
                    {"error": "difficulty must be an integer"}, status=400)
            activities = activities.filter(
                difficulty_min__lte=level, difficulty_max__gte=level)
        items = await _serialize(ActivitySerializer, activities.distinct())
        return _list_response(items, items[0]["version"] if items else None)


class ActivityDetailView(ApiKeyAPIView):
    async def get(self, request, id):
        activity = await aget_object_or_404(
            Activity.objects.prefetch_related("stages"), id=id)
        return Response(ActivitySerializer(activity).data)


class ComboListView(ApiKeyAPIView):
    async def get(self, request):
        combos = Combo.objects.prefetch_related("stages").all()
        stage = request.query_params.get("stage")
        if stage:
            combos = _filter_by_stage(combos, stage)
        items = await _serialize(ComboSerializer, combos.distinct())
        return _list_response(items, items[0]["version"] if items else None)


class ComboDetailView(ApiKeyAPIView):
    async def get(self, request, id):
        combo = await aget_object_or_404(
            Combo.objects.prefetch_related("stages"), id=id)
        return Response(ComboSerializer(combo).data)


class ServiceListView(ApiKeyAPIView):
    async def get(self, request):
        items = await _serialize(ServiceSerializer, Service.objects.all())
        return _list_response(items, items[0]["version"] if items else None)


# Published episodes are public reading material (US-024 B2, decided
# 2026-12-16): the browser player has no login and must not carry the
# family API key, which stays for Muse access and future writes.
# Draft and in-review episodes are never exposed here.
class EpisodeListView(APIView):
    async def get(self, request):
        episodes = Episode.objects.filter(status=Episode.Status.PUBLISHED)
        items = await _serialize(EpisodeSummarySerializer, episodes)
        return _list_response(items, None)


class EpisodeScriptView(APIView):
    async def get(self, request, id):
        # The response body is the script document itself, in the
        # player's ScriptData shape. Unpublished episodes are not
        # visible.
        episode = await aget_object_or_404(
            Episode, id=id, status=Episode.Status.PUBLISHED)
        return Response(episode.script)


# Map places are public like published episodes: the town map is the
# first screen and the browser carries no family API key. Episodes at a
# place are fetched separately (option B) so the location list does not
# grow with every episode; only published episodes are exposed.
class LocationListView(APIView):
    async def get(self, request):
        items = await _serialize(LocationSerializer, Location.objects.all())
        return _list_response(items, None)


class LocationEpisodesView(APIView):
    async def get(self, request, id):
        location = await aget_object_or_404(Location, id=id)
        episodes = Episode.objects.filter(
            location=location, status=Episode.Status.PUBLISHED)
        items = await _serialize(EpisodeSummarySerializer, episodes)
        return _list_response(items, None)


class VocabularyListView(ApiKeyAPIView):
    async def get(self, request):
        items = VocabularyItem.objects.filter(
            status=VocabularyItem.Status.PUBLISHED)
        kind = request.query_params.get("kind")
        if kind:
            if kind not in VocabularyItem.Kind.values:
                return Response(
                    {"error": f"unknown vocabulary kind: {kind}"}, status=400)
            items = items.filter(kind=kind)
        results = await _serialize(VocabularySerializer, items)
        return _list_response(results, None)
