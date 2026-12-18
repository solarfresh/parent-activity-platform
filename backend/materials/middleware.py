from asgiref.sync import iscoroutinefunction
from django.conf import settings
from django.http import HttpResponse
from django.utils.decorators import sync_and_async_middleware


@sync_and_async_middleware
def CorsMiddleware(get_response):
    # Async-capable (ASGI, tracker T01): the same CORS headers and
    # OPTIONS short-circuit as before, in both sync and async mode.
    if iscoroutinefunction(get_response):
        async def middleware(request):
            if request.method == "OPTIONS":
                response = HttpResponse(status=204)
            else:
                response = await get_response(request)
            return _add_cors_headers(response)
    else:
        def middleware(request):
            if request.method == "OPTIONS":
                response = HttpResponse(status=204)
            else:
                response = get_response(request)
            return _add_cors_headers(response)
    return middleware


def _add_cors_headers(response):
    response["Access-Control-Allow-Origin"] = settings.CORS_ALLOW_ORIGIN
    response["Access-Control-Allow-Headers"] = "Authorization, Content-Type"
    response["Access-Control-Allow-Methods"] = "GET, OPTIONS"
    return response
