from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0013_vocabulary_key"),
    ]

    operations = [
        migrations.AddField(
            model_name="vocabularyitem",
            name="version",
            field=models.PositiveIntegerField(default=1),
        ),
        migrations.AddField(
            model_name="vocabularyitem",
            name="content_hash",
            field=models.CharField(blank=True, default="", max_length=64),
        ),
    ]
