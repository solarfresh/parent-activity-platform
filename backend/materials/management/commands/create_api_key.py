from django.core.management.base import BaseCommand

from materials.auth import create_api_key


class Command(BaseCommand):
    help = "Create a family API key. The raw key is printed once; only its hash is stored."

    def add_arguments(self, parser):
        parser.add_argument("name")

    def handle(self, *args, **options):
        self.stdout.write(create_api_key(options["name"]))
