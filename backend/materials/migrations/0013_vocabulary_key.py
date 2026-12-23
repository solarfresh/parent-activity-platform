from django.db import migrations, models


KEYS = [
        ("7419183f-fe6c-57b2-82c3-4a1f5f7598d5", "word-ma"),
        ("bbd5f9d2-9a64-5fbf-8cbf-cf1b780b9162", "word-ta"),
        ("785f97ad-3b25-5284-b816-38fa00d4e2cf", "word-tang"),
        ("ff416774-58ff-5e71-a187-3598d074625a", "prop-egg-tart"),
        ("f96a97c3-50ea-5002-bbec-4e69efd5732a", "prop-panna-cotta"),
        ("c9467bcd-7b78-56c6-8891-77c4a74ba006", "prop-oven"),
        ("40e88b00-7d8b-5239-80b8-1d26b98bf3b9", "prop-fridge"),
        ("65fde6d0-3a5e-58bb-be4b-7050a2a3d956", "prop-strawberry-sauce"),
        ("83c338a2-5269-5538-8cb7-89c43c268a79", "prop-caramel-sauce"),
        ("2627f331-2774-56d6-8d68-91bbd1fa462c", "prop-rabbit"),
        ("b06edc92-45bc-5153-a9b9-5c660301dbe6", "background-kitchen"),
        ("87ae0b06-8689-5d6b-b211-d5602efa2452", "background-garden"),
        ("695fc148-450a-5b82-8196-79acaf99b8b9", "character-buzto"),
        ("6efbda8e-f0f4-5871-ae13-2a842f4d35ab", "character-rabbit-mom"),
        ("6c4b8930-7746-5b50-91d9-d472f7fc27cc", "stage-warm"),
        ("728d5670-c5d2-5598-bcd8-f17ce85a8543", "stage-magic"),
        ("791e3adf-d557-55be-92bf-77ec40481ee1", "stage-garden"),
        ("46bf4512-6daa-583a-83e3-9345c9de4945", "action-stir"),
        ("081c3597-5972-5909-af20-9119c067e7d1", "action-happy"),
        ("32646584-1833-523f-8b4d-dc8fe367bf9d", "action-eat"),
        ("99ec5750-78be-5509-a491-8d144a390ef9", "word-nai"),
        ("df0c6e7e-284e-587c-8303-38559fbfa445", "word-kao"),
        ("8d94e2fe-6433-5b5c-b56c-0e961645037e", "word-bing"),
        ("88176be9-4501-5247-82bb-ca32a2f9e419", "word-mei"),
        ("f479adbd-9977-52c6-8529-644c83b8de48", "word-bai"),
        ("7b77e146-9bc6-52ad-be3b-5c4ecf9f09e8", "word-mai"),
        ("3f2e81b4-0bd6-5343-8a84-b77d7a4dcdd5", "word-hong"),
        ("9e79c7f2-6793-5e55-9ebf-6d67641fda60", "prop-plate"),
        ("1aff3ffb-598c-5a88-9c12-4090d73d3961", "prop-barley-tea"),
        ("52154593-3ef6-5aad-b9ef-8325d6afe37b", "prop-black-tea"),
        ("87101a7f-c9fd-5378-92a2-512c5fa2debd", "stage-cool"),
        ("08d04c67-4a08-55db-bd8b-02a1de803947", "effect-chant"),
        ("c5a6a551-d469-567b-b279-79ab40ccaa84", "effect-hearts"),
        ("fe0a43ba-4484-50df-b136-a190e04e3d7b", "effect-confetti"),
        ("1efdc6ea-585d-5e01-be56-308660c9f041", "effect-snow"),
        ("4422c7ec-4794-575b-b26c-eed567aa6ce3", "effect-steam"),
        ("b74b6e56-82d8-555b-a092-13cf6781546e", "action-wave"),
        ("d8f43cdd-3ad8-58c0-a71f-b292a5161add", "action-point"),
        ("ca3da334-fcd0-5fc6-b3d1-06b3eefaffd8", "action-catch"),
        ("104fff6c-4eae-508a-99d1-c418476a529e", "prop-apron"),
        ("ed2f0684-fddc-5b80-845c-8a4fee935695", "prop-pink-dress"),
        ("5ea834fd-9f7d-59a3-bc1c-0d753a32ab62", "prop-overalls"),
        ("af86680e-e7f6-5f44-98d0-321002308377", "prop-mixing-bowl"),
        ("e8dda2de-ff4d-5eb2-97dd-47d150ffaa37", "prop-lid"),
        ("ddec6c63-8922-5464-8dc6-10e8c6753e36", "prop-snack"),
        ("758e177a-d931-5e53-b82e-db39374073b0", "prop-snack-plated"),
        ("8c94005b-6d02-5eb5-97b8-0d1a2aa5c8d9", "character-bear"),
        ("32123945-e527-5ff6-b5aa-a470087a3885", "character-mimi"),
        ("5c024db2-86ea-5bd6-b6f1-5594e15d49b7", "background-park"),
        ("a9c0868f-4c3a-5912-89f5-39c10094015f", "prop-ball"),
        ("ee686c50-16cc-5aca-b2da-b891cd9b62fd", "prop-run-in-grab-ball"),
        ("9c5e505c-8780-50d9-82f4-446116bd345e", "prop-wave-wait"),
        ("48cfbd82-3254-5efc-8229-2a0a156c1789", "prop-shout-stop"),
        ("4e9aeea3-5d8e-5c0f-851c-5f7265dc10d7", "prop-ask"),
        ("be2f7643-3393-5eb4-b532-18ad74f6e823", "prop-turn-away"),
        ("115abb5f-90a5-5cb9-a441-6dac5e7cbe46", "prop-ignore-her"),
        ("d8df1dea-27f2-5ea7-a0e9-39b9125670ef", "prop-greet-move"),
        ("eb679a45-cf0d-5a94-88c9-dbe816b66122", "prop-hide-ball"),
        ("33c10fe5-ce4f-5fe6-8a4a-69d129ce639e", "prop-keep-throwing"),
        ("94cafede-52b4-54c8-95d8-6377c486e874", "prop-shout-wake"),
        ("50b60e4f-89a9-57fe-8f49-05a9e5bee830", "prop-sit-with-her"),
        ("7faac5a6-5b97-509d-ade2-54385e6200cf", "prop-red-heart-shirt"),
        ("2d958dcd-4d63-54fa-9dc0-dd479b4d431e", "prop-blue-star-shirt"),
        ("a074e2ad-78de-5f21-84cd-03e389ba1221", "action-clap"),
        ("131e6fee-2b59-5cc0-8db2-2dd0f9acc5c2", "action-sit"),
        ("c71d03c1-5a46-536e-a474-00d0aaa655f7", "action-cover-ears"),
        ("179b1786-17fa-5a30-9e1b-31ff2a508686", "action-tired"),
        ("398b9c49-8323-4f99-a10e-1543d2310661", "prop-symbol-card-box"),
        ("eea283ca-f73e-464b-aba5-de833cdd687f", "background-courtyard-tree"),
        ("87c3202f-44aa-4b25-8063-0b29ac0d4db6", "prop-zhuyin-card-cup"),
        ("48ed7c6e-5c57-436a-9c2a-e75f4639bdf1", "prop-zhuyin-card-door"),
        ("b1c3df4f-226a-4e1e-af95-0806db14bc15", "prop-zhuyin-card-sprout"),
        ("a4550396-1e04-41fc-aae3-76dee23bfe8d", "prop-blank-card"),
        ("f53dcfc2-4708-5193-b5cb-0e3e21e798f9", "prop-milk"),
        ("c690d707-8021-5415-9978-92b6616239fe", "prop-juice"),
]


def fill_keys(apps, schema_editor):
    VocabularyItem = apps.get_model("materials", "VocabularyItem")
    for item_id, key in KEYS:
        VocabularyItem.objects.filter(id=item_id).update(key=key)


class Migration(migrations.Migration):

    dependencies = [
        ("materials", "0012_situation_invitation_card"),
    ]

    operations = [
        migrations.AddField(
            model_name="vocabularyitem",
            name="key",
            field=models.SlugField(max_length=128, null=True),
        ),
        migrations.RunPython(fill_keys, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="vocabularyitem",
            name="key",
            field=models.SlugField(max_length=128, unique=True),
        ),
    ]
