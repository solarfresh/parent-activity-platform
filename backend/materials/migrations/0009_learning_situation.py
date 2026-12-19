from django.db import migrations, models


# Known seed situations (US-043 T02): fill name/learning goal by
# title; any other existing row falls back to its title and its
# location's learning goal so no published row is left blank.
KNOWN = {
    "小兔子做點心給媽媽": ("想做點心給媽媽", "注音二拼", 1),
    "先看一看，再問一問": ("想加入朋友一起玩", "社會參照", 2),
}


def fill_situation_fields(apps, schema_editor):
    LearningSituation = apps.get_model("materials", "LearningSituation")
    for situation in LearningSituation.objects.select_related("location"):
        name, learning_goal, sort_order = KNOWN.get(
            situation.title,
            (situation.title, situation.location.learning_goal, 0))
        situation.name = name
        situation.learning_goal = learning_goal
        situation.sort_order = sort_order
        situation.save(update_fields=["name", "learning_goal", "sort_order"])


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0008_camelcase_kind_status_values"),
    ]

    operations = [
        migrations.RenameModel(
            old_name="Episode",
            new_name="LearningSituation",
        ),
        migrations.RenameModel(
            old_name="EpisodeVocabularyReference",
            new_name="LearningSituationVocabularyReference",
        ),
        migrations.RemoveConstraint(
            model_name="learningsituationvocabularyreference",
            name="unique_episode_vocabulary_ref",
        ),
        migrations.RenameField(
            model_name="learningsituationvocabularyreference",
            old_name="episode",
            new_name="situation",
        ),
        migrations.AlterField(
            model_name="learningsituation",
            name="location",
            field=models.ForeignKey(
                on_delete=models.deletion.PROTECT,
                related_name="situations",
                to="materials.location",
            ),
        ),
        migrations.AlterField(
            model_name="learningsituationvocabularyreference",
            name="situation",
            field=models.ForeignKey(
                on_delete=models.deletion.CASCADE,
                related_name="vocabulary_references",
                to="materials.learningsituation",
            ),
        ),
        migrations.AlterField(
            model_name="learningsituationvocabularyreference",
            name="vocabulary",
            field=models.ForeignKey(
                on_delete=models.deletion.CASCADE,
                related_name="situation_references",
                to="materials.vocabularyitem",
            ),
        ),
        migrations.AddField(
            model_name="learningsituation",
            name="name",
            field=models.CharField(default="", max_length=128),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="learningsituation",
            name="learning_goal",
            field=models.CharField(blank=True, default="", max_length=128),
        ),
        migrations.AddField(
            model_name="learningsituation",
            name="sort_order",
            field=models.IntegerField(default=0),
        ),
        migrations.RunPython(fill_situation_fields, migrations.RunPython.noop),
        migrations.AlterModelOptions(
            name="learningsituation",
            options={"ordering": ["sort_order", "name"]},
        ),
        migrations.AlterModelOptions(
            name="learningsituationvocabularyreference",
            options={"ordering": ["situation", "vocabulary"]},
        ),
        migrations.AddConstraint(
            model_name="learningsituationvocabularyreference",
            constraint=models.UniqueConstraint(
                fields=["situation", "vocabulary"],
                name="unique_situation_vocabulary_ref",
            ),
        ),
    ]
