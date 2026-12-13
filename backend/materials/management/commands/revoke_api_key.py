from django.core.management.base import BaseCommand, CommandError

from materials.models import ApiKey


class Command(BaseCommand):
    help = "Revoke API keys by name."

    def add_arguments(self, parser):
        parser.add_argument("name")

    def handle(self, *args, **options):
        updated = ApiKey.objects.filter(name=options["name"], is_active=True).update(is_active=False)
        if not updated:
            raise CommandError(f"No active API key named {options['name']}")
        self.stdout.write(self.style.SUCCESS(f"Revoked {updated} key(s) for {options['name']}."))
