FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py collectstatic --noinput
EXPOSE 8000
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py import_slice && python manage.py import_locations && python manage.py import_events && python manage.py import_situations && uvicorn config.asgi:application --host 0.0.0.0 --port 8000"]
