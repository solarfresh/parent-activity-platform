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

```bash
docker compose up --build
# frontend: http://localhost:5173   backend: http://localhost:8000
docker compose exec backend python manage.py create_api_key my-family
```

On startup the backend container runs `migrate`, `import_slice`,
`import_locations` (town-map locations), `import_events`
(story events), then `import_episodes` (episode scripts and
vocabulary) automatically, so the seed data is current after
every start. All imports are idempotent, so
re-running them after an update is safe.

Paste the printed key into the frontend "家庭 API key" field and load materials.
The raw key is printed once; only its SHA-256 hash is stored.
Revoke with `docker compose exec backend python manage.py revoke_api_key my-family`.

## Development

### Docker Compose with hot reload

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
# frontend: http://localhost:5555   backend: http://localhost:8000
```

As in production, the backend container runs `migrate`, `import_slice`,
`import_locations`, `import_events`, then `import_episodes` on startup, so the episode
scripts are in the database for
the player to load without a manual import step.

The dev override mounts the source trees into the containers and runs the
Vite dev server (HMR) plus uvicorn (ASGI, `--reload`) with
`DJANGO_DEBUG=1`, so code changes — including after `git pull` — apply without rebuilding images.
Rebuild only when dependencies change (`frontend/package.json` or
`backend/requirements.txt`):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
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
python manage.py import_episodes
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

Published episodes and town map places are public reading material: the
episode and location endpoints need
no key, and draft or in-review episodes are never exposed (404). Every
other endpoint requires a family API key (`Authorization: Bearer <key>`),
which stays for Muse access and future co-editing writes — it must not
ship in the browser.

| Endpoint | Auth | Notes |
| --- | --- | --- |
| `GET /api/v1/episodes` | public | published episode list (id, title, revision) |
| `GET /api/v1/episodes/{id}` | public | published episode script document (player `ScriptData` shape) |
| `GET /api/v1/locations` | public | town map places (id, name, learning goal, sort order) |
| `GET /api/v1/locations/{id}/episodes` | public | published episodes at a place (id, title); unknown place 404 |
| `GET /api/v1/vocabulary?kind=prop` | API key | published vocabulary, filter by kind (`word`/`prop`/`background`/`character`/`effect`/`action`/`stageMode`) |
| `GET /api/v1/stages?direction=R` | API key | stage list, filter by direction |
| `GET /api/v1/stages/{id}` | API key | stage definition + observation indicators |
| `GET /api/v1/activities?stage={stage-id}&category=...&difficulty=2` | API key | filter by stage/category/difficulty |
| `GET /api/v1/activities/{id}` | API key | activity detail with variants |
| `GET /api/v1/combos?stage={stage-id}` | API key | combination list |
| `GET /api/v1/combos/{id}` | API key | combination steps, pairing tips, observation |
| `GET /api/v1/services` | API key | pairable services |

Ids are UUIDs (not guessable slugs); human-readable text is in the
`name`/`title` fields. Response keys are camelCase (for example a location's
`worldId`, `learningGoal`, and `sortOrder`, and an episode summary's
`locationId` and `formatVersion`), matching the frontend interfaces. The
script document itself uses the same camelCase set, including the seed
envelope's `formatVersion` and the vocabulary kind value `stageMode`
(status `inReview`); the old snake_case names are not accepted.
Material responses include the material `version`. There are no
private-data endpoints.

```bash
curl localhost:8000/api/v1/episodes/b89cabbd-36a9-5039-b0a0-46a0c274b9c3  # 小兔子做點心給媽媽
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
Seed episode scripts and their vocabulary live in
`backend/materials/data/episodes.json`; re-import with
`python manage.py import_episodes`.
