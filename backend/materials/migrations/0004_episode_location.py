from django.db import migrations, models
import django.db.models.deletion


def backfill_home(apps, schema_editor):
    # Startup runs migrate before import_locations, so the home row may
    # not exist yet on an existing database; create it with its seed
    # values (import_locations later upserts the same slug).
    Location = apps.get_model("materials", "Location")
    Episode = apps.get_model("materials", "Episode")
    if not Episode.objects.filter(location__isnull=True).exists():
        return
    home, _ = Location.objects.get_or_create(
        slug="home",
        defaults={
            "name": "家",
            "world_id": "strawberry-town",
            "learning_goal": "注音二拼",
            "sort_order": 1,
        },
    )
    Episode.objects.filter(location__isnull=True).update(location=home)


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0003_location"),
    ]

    operations = [
        migrations.AddField(
            model_name="episode",
            name="location",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="episodes",
                to="materials.location",
            ),
        ),
        migrations.RunPython(backfill_home, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="episode",
            name="location",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="episodes",
                to="materials.location",
            ),
        ),
    ]
