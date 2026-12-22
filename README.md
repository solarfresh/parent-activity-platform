# Parent Activity Platform

Shared parent-child activity materials platform (prototype). Multiple parents
co-prepare structured teaching materials (growth stages, activities, difficulty,
categories, combinations, observation-indicator definitions). Each family's own
AI assistant connects read-only via REST API; private family records never enter
the platform. How to pick activities, record observations, and decide when to
advance is decided by each family with its own assistant — the platform only
publishes the shared material structure.

First slice: 線上引導・線下實作型 (guided online, hands-on offline) — 8 stages
(R1–R2, E1–E3, F1–F3), 5 activities, 5 combinations, 5 services.
Material content is in Traditional Chinese (zh-TW) and de-privatized.

## Production

Run with Docker Compose. The frontend image is built and served by nginx;
code changes require rebuilding the images (`--build`).

Production requires a secret key: settings fail at startup when
`DJANGO_DEBUG` is off and `DJANGO_SECRET_KEY` is unset (there is no
development-secret fallback in production). Set it in the shell or a
local `docker-vars.env` file (see `docker-vars.env.example`);
the other backend variables
(`DJANGO_ALLOWED_HOSTS`, `SQLITE_PATH`, `CORS_ALLOW_ORIGIN`) keep
their defaults unless overridden.

Google login additionally requires `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` from the platform maintainer's Google Cloud
project (parents never set these up); the secret stays in the
backend environment, never in the repo. Register each deployment's
redirect URI (localhost for development, the production domain
later) in that project. Without these variables the Google login
endpoint fails loudly; the rest of the platform still runs.

```bash
DJANGO_SECRET_KEY=<long-random-value> docker compose up --build
# frontend: http://localhost:5173   backend: http://localhost:8000
docker compose exec backend python manage.py create_api_key my-family
```

On startup the backend container runs `migrate`, `import_slice`,
`import_locations` (town-map locations), `import_events`
(story events), then `import_situations` (situation scripts and
vocabulary) automatically, so the seed data is current after
every start. All imports are idempotent, so
re-running them after an update is safe.

Paste the printed key into the frontend "家庭 API key" field and load materials.
The raw key is printed once; only its SHA-256 hash is stored.
Revoke with `docker compose exec backend python manage.py revoke_api_key my-family`.

## Development

### Docker Compose with hot reload

Copy the override example once; compose loads
`docker-compose.override.yml` (gitignored, local only) automatically,
so development is plain `docker compose up`:

```bash
cp docker-compose.override.yml.example docker-compose.override.yml
docker compose up
# frontend: http://localhost:5555   backend: http://localhost:8000
```

The production shape explicitly excludes the override:
`docker compose -f docker-compose.yml up`.

As in production, the backend container runs `migrate`, `import_slice`,
`import_locations`, `import_events`, then `import_situations` on startup, so the situation
scripts are in the database for
the player to load without a manual import step.

The override mounts the source trees into the containers and runs the
Vite dev server (HMR) plus uvicorn (ASGI, `--reload`, file watching via
watchfiles) with `DJANGO_DEBUG=1`, so code changes — including after
`git pull` — apply without rebuilding images. Rebuild only when
dependencies change (`frontend/package.json` or
`backend/requirements.txt`):

```bash
docker compose up --build
```

### Run locally without Docker

Backend (Python 3.12):

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py import_slice
python manage.py import_locations
python manage.py import_events
python manage.py import_situations
python manage.py create_api_key my-family
uvicorn config.asgi:application --port 8000 --reload
```

Frontend (Node 22), in another terminal:

```bash
cd frontend
npm install
npm run dev   # http://localhost:5173, proxies /api to localhost:8000
```

## API (read-only)

Published situations and town map places are public reading material: the
situation and location endpoints need
no key, and draft or in-review situations are never exposed (404). Every
other endpoint requires a family API key (`Authorization: Bearer <key>`),
which stays for Muse access and future co-editing writes — it must not
ship in the browser.

Endpoint documentation is generated from the serializers with
drf-spectacular: open http://localhost:8000/api/docs for the Swagger
UI, or http://localhost:8000/api/schema for the OpenAPI schema.
Both are development-only (`DEBUG` on) and return 404 in production.

### API naming conventions

- Ids are UUIDs (not guessable slugs); human-readable text is in the
  `name`/`title` fields.
- Response keys are camelCase (for example a location's `worldId`,
  `sortOrder`, and `publishedSituationCount`, and a situation summary's
  `learningGoal`, `locationId`, and `formatVersion`), matching the
  frontend interfaces.
- The script document itself uses the same camelCase set, including the
  seed envelope's `formatVersion` and the vocabulary kind value
  `stageMode` (status `inReview`); the old snake_case names are not
  accepted.
- Material responses include the material `version`.
- There are no private-data endpoints.

```bash
curl localhost:8000/api/v1/situations/b89cabbd-36a9-5039-b0a0-46a0c274b9c3  # 小兔子做點心給媽媽
curl -H "Authorization: Bearer <key>" localhost:8000/api/v1/combos/52f2dc50-e699-54d9-882d-9c44de730416  # 英文兒歌＋共讀繪本
```

## Tests

```bash
cd backend && python manage.py test
cd frontend && npm test          # Vitest flow-layer tests
cd frontend && npm run build     # typecheck + bundle
```

## Scope

Prototype only: no co-editing proposals/review, no accounts UI, no payments,
no ranking, no fixed timetable, no private records. Seed materials live in
`backend/materials/data/slice.json`; re-import with `python manage.py import_slice`.
Seed situation scripts and their vocabulary live in
`backend/materials/data/situations.json`; re-import with
`python manage.py import_situations`.
