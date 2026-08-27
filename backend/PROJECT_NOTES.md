# F1 Analytics API — Project Notes

## What's built so far

- **NestJS** backend (TypeScript) — structured like Spring Boot: modules,
  controllers, services, dependency injection.
- **MongoDB** (via Mongoose) — stores `Driver` documents, including nested
  `careerStats` array and a free-form `extra` field. This is the kind of
  variable-shape data that's awkward in a rigid relational schema.
- **ClickHouse** — stores lap-by-lap telemetry (`laps` table) using the
  MergeTree engine, ordered for fast per-session/per-driver queries. Includes
  a batch insert method and one example aggregate query (avg lap time per
  driver in a session).

## Why this split (this is basically your elevator pitch to interviewers)

- Mongo = flexible, document-shaped, low-volume "reference" data.
- ClickHouse = rigid schema, but built for fast aggregation over millions
  of rows of time-series data. Wrong tool for driver profiles, right tool
  for lap telemetry.
- Using both, on purpose, for different reasons > using one DB for
  everything because it's familiar.

## Setup

1. Copy `.env.example` to `.env` and fill in your Mongo/ClickHouse
   connection info (Atlas free tier + ClickHouse Cloud free tier both work,
   or run both locally via Docker).
2. `npm install`
3. `npm run start:dev`
4. Test it:
   ```
   curl -X POST http://localhost:3000/drivers \
     -H "Content-Type: application/json" \
     -d '{"driverId":"verstappen","fullName":"Max Verstappen","currentTeam":"Red Bull","permanentNumber":1}'

   curl http://localhost:3000/drivers
   ```

## Next steps (in build order)

1. `races` module (Mongo) — race calendar, results per race
2. ~~Ingestion script — pull real data from the OpenF1 API~~ done, see
   `src/ingest.ts` (`npm run ingest`)
3. ~~`standings` endpoint aggregating points across a season~~ done —
   `GET /standings/:sessionKey`, aggregated from ClickHouse lap data
4. ~~JWT auth module (guard the write endpoints)~~ done — see
   [AUTH_NOTES.md](AUTH_NOTES.md) for the flow and example curl commands
5. Angular frontend consuming this API — driver list, lap comparison chart
6. Deploy: Render/Railway for the API, MongoDB Atlas + ClickHouse Cloud
   free tiers for the DBs

## TIL posts you can write from what exists RIGHT NOW

You don't need to wait until this is "done" — you already have enough to post:

1. "TIL: why I chose MongoDB for driver profiles but ClickHouse for lap
   telemetry in the same app" — the architecture decision itself is a post
2. "TIL: NestJS modules feel exactly like Spring Boot's — here's the
   mapping" — controller/service/DI comparison, code side by side
3. "TIL: ClickHouse's MergeTree engine and why table ORDER BY isn't the
   same as an index in Postgres/MySQL"
4. "TIL: Mongoose's nested sub-documents vs. a normalized SQL join table —
   tradeoffs I hit modeling F1 driver career stats"
5. "TIL: NestJS's global ValidationPipe + class-validator — auto-validates
   DTOs so I stopped writing manual if-checks in controllers"
6. Post the compile-clean scaffold itself: "Day 1: got Mongo + ClickHouse
   + NestJS talking to each other. Here's the folder structure and why."

Each of these takes 10 minutes to write and you already did the work.
