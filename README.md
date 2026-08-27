# F1 Analytics

A full-stack Formula 1 analytics platform — browse real race sessions, compare lap
times, and view championship standings. Built to deliberately explore multiple
databases and data sources, each chosen for what it's actually good at, rather than
using one tool for everything.

**Stack:** NestJS · Angular · MongoDB · ClickHouse · JWT Auth

---

## What it does

- Browse F1 race weekends from 2023–2026 and drill into a specific session
- View real lap-by-lap pace data for that session, aggregated per driver
- View real championship standings (driver points, wins, constructor rankings) per season
- Register/log in, with protected write endpoints
- Dark/light theme, persisted across sessions

## Why two databases

This project intentionally uses two different databases for two different reasons,
not as a resume checklist:

| Data | Database | Why |
|---|---|---|
| Driver profiles | **MongoDB** | Nested, variable-shape data (career stats, notes) read as a whole document — a natural fit for a document store, no rigid schema needed. |
| Lap telemetry | **ClickHouse** | Flat, uniform rows, but potentially millions of them, queried with heavy aggregation ("average lap time per driver in this session"). A columnar store reads only the relevant columns instead of scanning full rows, making this kind of query fast at scale — the exact opposite trade-off Mongo makes. |

## Why two F1 APIs

- **[OpenF1](https://openf1.org)** — real session and lap-by-lap telemetry, but only
  covers 2023 onward and has no concept of championship points.
- **[Jolpica](https://api.jolpi.ca)** (Ergast's maintained successor) — real
  season-long championship standings (driver points, constructor points), but no
  lap-level telemetry.

Neither API does both jobs, so the app uses each for what it's actually built for.

## Architecture

```
OpenF1 API ──┐
             ├──> Ingestion script ──> MongoDB (drivers)
             │                    └──> ClickHouse (lap telemetry)
Jolpica API ─┘                              │
                                             ▼
                                       NestJS API
                                             │
                                             ▼
                                    Angular frontend
```

## Getting started

### Prerequisites
- Node.js 20+
- Docker (for MongoDB and ClickHouse)

### 1. Start the databases

```bash
docker network create f1-net

docker run -d --name f1-mongo --network f1-net -p 27017:27017 mongo:7

docker run -d --name f1-clickhouse --network f1-net \
  -p 8123:8123 -p 9000:9000 \
  -e CLICKHOUSE_PASSWORD=yourpassword \
  clickhouse/clickhouse-server
```

Create the ClickHouse database (one-time, via `localhost:8123/play`):
```sql
CREATE DATABASE IF NOT EXISTS f1;
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # fill in your ClickHouse password and JWT secret
npm install
npm run start:dev
```

### 3. Ingest real data

```bash
npm run ingest -- <session_key>
```

Find a `session_key` via `GET /sessions?year=2024` (or any year 2023–2026) once the
backend is running.

### 4. Frontend

```bash
cd frontend
npm install
npx ng serve
```

Open `http://localhost:4200`.

## Tech notes / things I learned building this

- ClickHouse's `MergeTree` engine and why `ORDER BY` at table-creation time matters
  for query performance, unlike a regular SQL index
- Mongoose upserts (`findOneAndUpdate` with `upsert: true`) for idempotent ingestion
  scripts
- NestJS's module/provider/DI system maps closely to Spring Boot's, once you see past
  the different keywords
- Handling third-party API rate limits (429s) with retry + backoff
- Two APIs describing the same domain (F1) can have completely different, non-
  overlapping data models — plan around that rather than forcing one shape

## Roadmap

- [ ] Deploy live (Render/Railway free tier)
- [ ] Driver head-to-head comparison view
- [ ] Tire strategy visualization per race

## License

MIT
