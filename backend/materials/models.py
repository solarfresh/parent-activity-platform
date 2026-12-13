from django.db import models


class Stage(models.Model):
    code = models.CharField(max_length=8, unique=True)
    direction = models.CharField(max_length=8)
    direction_name = models.CharField(max_length=64)
    name = models.CharField(max_length=128)
    description = models.TextField()
    steps = models.JSONField(default=list)
    pass_evidence = models.TextField()
    approach = models.JSONField(default=list)
    observation = models.JSONField(default=dict)
    stuck_tip = models.TextField()
    sort_order = models.IntegerField(default=0)
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["sort_order", "code"]


class Activity(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=128)
    category = models.CharField(max_length=128)
    summary = models.TextField()
    skills = models.JSONField(default=list)
    stages = models.ManyToManyField(Stage, related_name="activities")
    difficulty_min = models.IntegerField()
    difficulty_max = models.IntegerField()
    variants = models.JSONField(default=list)
    common_practice = models.TextField()
    observation = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["id"]


class Combo(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=128)
    scenario = models.CharField(max_length=128)
    scenario_reason = models.TextField()
    stages = models.ManyToManyField(Stage, related_name="combos")
    difficulty_min = models.IntegerField()
    difficulty_max = models.IntegerField()
    steps = models.JSONField(default=list)
    pairing_tip = models.TextField()
    observation = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["id"]


class Service(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=128)
    activity_slugs = models.JSONField(default=list)
    description = models.TextField()
    pairing = models.TextField()
    version = models.CharField(max_length=32)

    class Meta:
        ordering = ["id"]


class ApiKey(models.Model):
    name = models.CharField(max_length=128)
    key_hash = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
