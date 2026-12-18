# T04c: the script-document surface uses one camelCase naming set.
# The vocabulary kind value stage_mode and the status value in_review
# become stageMode / inReview; existing rows are rewritten in place
# (no dual-read compatibility for the old values).

from django.db import migrations, models


def rename_values(apps, schema_editor):
    VocabularyItem = apps.get_model("materials", "VocabularyItem")
    Episode = apps.get_model("materials", "Episode")
    VocabularyItem.objects.filter(kind="stage_mode").update(kind="stageMode")
    VocabularyItem.objects.filter(status="in_review").update(status="inReview")
    Episode.objects.filter(status="in_review").update(status="inReview")


def restore_values(apps, schema_editor):
    VocabularyItem = apps.get_model("materials", "VocabularyItem")
    Episode = apps.get_model("materials", "Episode")
    VocabularyItem.objects.filter(kind="stageMode").update(kind="stage_mode")
    VocabularyItem.objects.filter(status="inReview").update(status="in_review")
    Episode.objects.filter(status="inReview").update(status="in_review")


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0007_event"),
    ]

    operations = [
        migrations.AlterField(
            model_name="episode",
            name="status",
            field=models.CharField(
                choices=[("draft", "草稿"), ("inReview", "待審核"),
                         ("published", "已發布")],
                default="draft", max_length=16),
        ),
        migrations.AlterField(
            model_name="vocabularyitem",
            name="kind",
            field=models.CharField(
                choices=[("word", "字"), ("prop", "道具"), ("background", "背景"),
                         ("character", "角色"), ("effect", "特效"),
                         ("action", "動作"), ("stageMode", "舞台模式")],
                max_length=16),
        ),
        migrations.AlterField(
            model_name="vocabularyitem",
            name="status",
            field=models.CharField(
                choices=[("draft", "草稿"), ("inReview", "待審核"),
                         ("published", "已發布")],
                default="draft", max_length=16),
        ),
        migrations.RunPython(rename_values, restore_values),
    ]
