from django.urls import path

from materials import views

urlpatterns = [
    path("api/v1/stages", views.stage_list),
    path("api/v1/stages/<uuid:id>", views.stage_detail),
    path("api/v1/activities", views.activity_list),
    path("api/v1/activities/<uuid:id>", views.activity_detail),
    path("api/v1/combos", views.combo_list),
    path("api/v1/combos/<uuid:id>", views.combo_detail),
    path("api/v1/services", views.service_list),
    path("api/v1/episodes", views.episode_list),
    path("api/v1/episodes/<uuid:id>", views.episode_script),
    path("api/v1/locations", views.location_list),
    path("api/v1/locations/<uuid:id>/episodes", views.location_episodes),
    path("api/v1/vocabulary", views.vocabulary_list),
]
