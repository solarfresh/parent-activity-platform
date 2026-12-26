# Catalog media label (US-079 T02): every media row gains an
# optional label — the media's own description, in the nature of a
# column comment (what this file is; a picture's alt text, an audio
# clip's spoken line). Pictures and audio share the field, and it is
# nullable: no label is a normal state, not missing data (D08).
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0016_catalog_media"),
    ]

    operations = [
        migrations.AddField(
            model_name="catalogmedia",
            name="label",
            field=models.CharField(blank=True, max_length=200, null=True),
        ),
    ]
