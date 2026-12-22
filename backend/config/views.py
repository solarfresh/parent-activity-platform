"""Runtime config endpoint (issue #189 T02).

The frontend needs a few public values at runtime (third-party
login client IDs today, other public settings later). They live
in the backend environment next to their secrets, so the backend
serves the public parts here and the frontend carries no vars of
its own: one place to fill in, and the same path in development
and production instead of build-time Vite variables.

Only public values belong in this response. Secrets (client
secrets, secret key) must never be added.
"""

from adrf.views import APIView
from django.conf import settings
from rest_framework.response import Response


class RuntimeConfigView(APIView):
    authentication_classes = []
    permission_classes = []

    async def get(self, request):
        return Response({
            "auth": {
                "googleClientId": settings.GOOGLE_CLIENT_ID or None,
            },
        })
