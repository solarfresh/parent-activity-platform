# Catalog media foundation (US-097 T02): a catalog item carries a set
# of named media files (picture or audio) stored on the backend, so
# media no longer has to ship inside the frontend bundle. The file
# path is content-addressed (sha256 in the path), which is what makes
# the media URL change exactly when the file content changes.
from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0015_catalog_rename"),
    ]

    operations = [
        migrations.CreateModel(
            name="CatalogMedia",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("name", models.SlugField(max_length=128)),
                ("file", models.FileField(upload_to="")),
                ("content_hash", models.CharField(max_length=64)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("catalog_item", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="media_files", to="materials.catalogitem")),
            ],
            options={
                "ordering": ["catalog_item", "name"],
            },
        ),
        migrations.AddConstraint(
            model_name="catalogmedia",
            constraint=models.UniqueConstraint(fields=("catalog_item", "name"), name="unique_catalog_media_name"),
        ),
    ]
