"""Admin account output shape (US-055 T02)."""

from rest_framework import serializers


class AdminAccountSerializer(serializers.Serializer):
    id = serializers.UUIDField(source="profile.id")
    name = serializers.CharField(source="first_name")
    email = serializers.EmailField()
    roles = serializers.SerializerMethodField()
    isActive = serializers.BooleanField(source="is_active")

    def get_roles(self, user):
        return sorted(user.groups.values_list("name", flat=True))
