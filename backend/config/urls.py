from django.conf import settings
from django.http import Http404
from django.urls import path, re_path
from django.views.static import serve

from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from iam.views import (
    AdminAccountsView, AdminDeactivateView, AdminGroupsView, AdminRolesView,
    GoogleLoginView, LogoutView, MeView)
from materials import views

from .views import RuntimeConfigView


def _serve_catalog_media(request, path):
    """Serve one catalog media file (US-097 T04).

    document_root is read from the current settings on every
    request instead of being bound when this module is imported,
    so serving always reads the same MEDIA_ROOT the storage side
    writes to. The two desynced whenever MEDIA_ROOT changed after
    import — the backend media tests override it, and their
    serving cases answered 404 while storage wrote elsewhere.
    """
    return serve(request, path, document_root=settings.MEDIA_ROOT)


# The generated API documentation is a development aid only. In
# production (DEBUG off) the schema and Swagger UI must not expose
# the API structure, so both endpoints answer 404 there.
class DebugOnlySchemaView(SpectacularAPIView):
    def dispatch(self, request, *args, **kwargs):
        if not settings.DEBUG:
            raise Http404
        return super().dispatch(request, *args, **kwargs)


class DebugOnlyDocsView(SpectacularSwaggerView):
    def dispatch(self, request, *args, **kwargs):
        if not settings.DEBUG:
            raise Http404
        return super().dispatch(request, *args, **kwargs)


urlpatterns = [
    path("api/schema", DebugOnlySchemaView.as_view(), name="schema"),
    path("api/docs", DebugOnlyDocsView.as_view(url_name="schema"), name="docs"),
    path("api/v1/config", RuntimeConfigView.as_view()),
    path("api/v1/auth/google", GoogleLoginView.as_view()),
    path("api/v1/auth/me", MeView.as_view()),
    path("api/v1/auth/logout", LogoutView.as_view()),
    path("api/v1/admin/accounts", AdminAccountsView.as_view()),
    path("api/v1/admin/accounts/<uuid:id>/deactivate",
         AdminDeactivateView.as_view()),
    path("api/v1/admin/accounts/<uuid:id>/roles", AdminRolesView.as_view()),
    path("api/v1/admin/groups", AdminGroupsView.as_view()),
    path("api/v1/stages", views.StageListView.as_view()),
    path("api/v1/stages/<uuid:id>", views.StageDetailView.as_view()),
    path("api/v1/activities", views.ActivityListView.as_view()),
    path("api/v1/activities/<uuid:id>", views.ActivityDetailView.as_view()),
    path("api/v1/combos", views.ComboListView.as_view()),
    path("api/v1/combos/<uuid:id>", views.ComboDetailView.as_view()),
    path("api/v1/services", views.ServiceListView.as_view()),
    path("api/v1/situations", views.LearningSituationListView.as_view()),
    path("api/v1/situations/<uuid:id>", views.LearningSituationScriptView.as_view()),
    path("api/v1/locations", views.LocationListView.as_view()),
    path("api/v1/locations/<uuid:id>/situations", views.LocationSituationsView.as_view()),
    path("api/v1/catalog", views.CatalogListView.as_view()),
    # Catalog media files (US-097 T04): served by Django in every
    # environment — WhiteNoise covers only collected static files.
    # The serve view resolves the path inside MEDIA_ROOT and rejects
    # anything outside it. The prefix matches MEDIA_URL.
    re_path(r"^media/(?P<path>.*)$", _serve_catalog_media),
]
