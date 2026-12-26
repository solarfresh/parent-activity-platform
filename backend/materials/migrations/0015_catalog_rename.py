# Rename the vocabulary catalog to catalog items (US-088 T03): the model
# holds every kind of reusable entry (word / prop / background / character /
# effect / action / stageMode), not just words, so the vocabulary name was
# misleading. Identifiers only — no data rows or key values change.
#
# Operation order matters: the old UniqueConstraint names the field
# "vocabulary", so it must be removed before the AlterField below —
# on SQLite an AlterField remakes the table from the current state,
# and rendering the still-present constraint would look up the
# already-renamed field and fail with FieldDoesNotExist.
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0014_vocabulary_versioning"),
    ]

    operations = [
        migrations.RenameModel(
            old_name="VocabularyItem",
            new_name="CatalogItem",
        ),
        migrations.RenameModel(
            old_name="LearningSituationVocabularyReference",
            new_name="LearningSituationCatalogReference",
        ),
        migrations.RenameField(
            model_name="learningsituationcatalogreference",
            old_name="vocabulary",
            new_name="catalog_item",
        ),
        migrations.RemoveConstraint(
            model_name="learningsituationcatalogreference",
            name="unique_situation_vocabulary_ref",
        ),
        migrations.AlterField(
            model_name="learningsituationcatalogreference",
            name="situation",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="catalog_references",
                to="materials.learningsituation",
            ),
        ),
        migrations.AddConstraint(
            model_name="learningsituationcatalogreference",
            constraint=models.UniqueConstraint(
                fields=("situation", "catalog_item"),
                name="unique_situation_catalog_ref",
            ),
        ),
    ]
