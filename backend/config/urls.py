from django.urls import path

from materials import views

urlpatterns = [
    path("api/v1/stages", views.stage_list),
    path("api/v1/stages/<str:code>", views.stage_detail),
    path("api/v1/activities", views.activity_list),
    path("api/v1/activities/<str:slug>", views.activity_detail),
    path("api/v1/combos", views.combo_list),
    path("api/v1/combos/<str:slug>", views.combo_detail),
    path("api/v1/services", views.service_list),
    path("api/v1/episodes", views.episode_list),
    path("api/v1/episodes/<str:slug>", views.episode_script),
    path("api/v1/vocabulary", views.vocabulary_list),
]
