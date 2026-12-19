from django.urls import path

from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from materials import views

urlpatterns = [
    path("api/schema", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("api/v1/stages", views.StageListView.as_view()),
    path("api/v1/stages/<uuid:id>", views.StageDetailView.as_view()),
    path("api/v1/activities", views.ActivityListView.as_view()),
    path("api/v1/activities/<uuid:id>", views.ActivityDetailView.as_view()),
    path("api/v1/combos", views.ComboListView.as_view()),
    path("api/v1/combos/<uuid:id>", views.ComboDetailView.as_view()),
    path("api/v1/services", views.ServiceListView.as_view()),
    path("api/v1/episodes", views.EpisodeListView.as_view()),
    path("api/v1/episodes/<uuid:id>", views.EpisodeScriptView.as_view()),
    path("api/v1/locations", views.LocationListView.as_view()),
    path("api/v1/locations/<uuid:id>/episodes", views.LocationEpisodesView.as_view()),
    path("api/v1/vocabulary", views.VocabularyListView.as_view()),
]
