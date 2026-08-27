// Standalone ingestion script: pulls one F1 session's drivers/stints/laps from
// the OpenF1 API, upserts drivers into MongoDB, and batch-inserts laps into
// ClickHouse.
//
// Usage: npm run ingest -- <sessionKey>   (e.g. npm run ingest -- 9161)
//    or: SESSION_KEY=9161 npm run ingest
//
// This is deliberately NOT an HTTP endpoint. Ingestion is a one-shot batch
// job you run on demand (or from a cron/CI step) — it doesn't need a server
// listening for requests, so createApplicationContext() boots just the Nest
// DI container (services, config, DB connections) without starting Express.
// That's cheaper and means nothing external can accidentally trigger a
// re-ingest by hitting a route.
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DriversService } from './drivers/drivers.service';
import { ClickhouseService, LapRecord } from './clickhouse/clickhouse.service';

const OPENF1_BASE = 'https://api.openf1.org/v1';

// Session key resolution order: CLI arg (`npm run ingest -- 9161`) beats
// SESSION_KEY env var beats the hardcoded default. The CLI arg wins when
// both are given because it's the one you just typed for *this* run —
// the env var is more like a standing default for a shell/CI environment.
// Historical OpenF1 data (past sessions) is public and needs no API key,
// so a real session_key works out of the box as a default — anyone running
// this script gets a working example without first hunting for credentials.
const SESSION_KEY = Number(process.argv[2] ?? process.env.SESSION_KEY ?? 9161);

if (!Number.isInteger(SESSION_KEY)) {
  console.error(
    `Invalid session key "${process.argv[2] ?? process.env.SESSION_KEY}" — must be an integer.`,
  );
  process.exit(1);
}

// ClickHouse client work best with batched inserts rather than one write per
// row: each insert() call has fixed overhead (network round trip, part
// creation on the ClickHouse side), so 500 laps in one call is dramatically
// cheaper than 500 separate calls. 500 is just a reasonable middle ground —
// big enough to amortize overhead, small enough that one failed batch doesn't
// throw away the whole session's worth of work.
const BATCH_SIZE = 500;

interface OpenF1Driver {
  driver_number: number;
  full_name: string;
  name_acronym: string;
  team_name: string;
  country_code: string;
}

interface OpenF1Stint {
  driver_number: number;
  compound: string;
  lap_start: number;
  lap_end: number;
}

interface OpenF1Lap {
  session_key: number;
  driver_number: number;
  lap_number: number;
  lap_duration: number | null;
  date_start: string | null;
}

interface OpenF1SessionMeta {
  session_name: string;
  session_type: string;
  date_start: string;
  circuit_short_name: string;
  country_name: string;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

async function main() {
  // createApplicationContext gives us the same DI container app.module.ts
  // wires up for the HTTP server (Mongo connection, ClickhouseService, etc.)
  // but with no controllers/routes bound — exactly what a script needs.
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const driversService = app.get(DriversService);
    const clickhouseService = app.get(ClickhouseService);

    // Look up and print what this session actually is before pulling any
    // data — session keys are opaque integers, so without this it's easy
    // to kick off an ingest against the wrong race without noticing until
    // the standings page shows unexpected numbers.
    const sessionMetas = await fetchJson<OpenF1SessionMeta[]>(
      `${OPENF1_BASE}/sessions?session_key=${SESSION_KEY}`,
    );
    const sessionMeta = sessionMetas[0];
    if (!sessionMeta) {
      throw new Error(
        `No session found for session_key=${SESSION_KEY} — check the key and try again.`,
      );
    }
    console.log(
      `Ingesting session_key=${SESSION_KEY}: ${sessionMeta.session_name} ` +
        `(${sessionMeta.session_type}) — ${sessionMeta.circuit_short_name}, ` +
        `${sessionMeta.country_name} — ${sessionMeta.date_start}`,
    );

    // --- Drivers -> MongoDB ---------------------------------------------
    const drivers = await fetchJson<OpenF1Driver[]>(
      `${OPENF1_BASE}/drivers?session_key=${SESSION_KEY}`,
    );
    console.log(`Fetched ${drivers.length} drivers`);

    for (const driver of drivers) {
      // name_acronym (e.g. "VER") is a short, human-readable, effectively
      // stable id — much friendlier than the raw driver_number for anyone
      // reading the DB directly. Fall back to driver_number only when the
      // API doesn't give us an acronym, so every driver still gets an id.
      const driverId = (
        driver.name_acronym || String(driver.driver_number)
      ).toLowerCase();

      // Upsert (not create) so re-running this script for the same session
      // updates existing driver records instead of erroring on a duplicate
      // driverId or leaving stale duplicates behind.
      await driversService.upsertByDriverId(driverId, {
        fullName: driver.full_name,
        nationality: driver.country_code,
        currentTeam: driver.team_name,
        permanentNumber: driver.driver_number,
      });
    }
    console.log(`Upserted ${drivers.length} drivers into MongoDB`);

    // --- Stints -> in-memory lookup for lap -> compound -------------------
    const stints = await fetchJson<OpenF1Stint[]>(
      `${OPENF1_BASE}/stints?session_key=${SESSION_KEY}`,
    );
    console.log(`Fetched ${stints.length} stints`);

    // The laps endpoint doesn't include tyre compound directly — that lives
    // on stints, each of which covers a lap range (lap_start..lap_end) for
    // one driver. So to label a lap with its compound we look up which
    // stint's range contains that lap number for that driver.
    function compoundForLap(driverNumber: number, lapNumber: number): string {
      const stint = stints.find(
        (s) =>
          s.driver_number === driverNumber &&
          lapNumber >= s.lap_start &&
          lapNumber <= s.lap_end,
      );
      return stint?.compound ?? 'UNKNOWN';
    }

    // --- Laps -> ClickHouse ------------------------------------------------
    const rawLaps = await fetchJson<OpenF1Lap[]>(
      `${OPENF1_BASE}/laps?session_key=${SESSION_KEY}`,
    );
    console.log(`Fetched ${rawLaps.length} laps`);

    // lap_duration/date_start come back null for in-laps, out-laps, and
    // laps cut short by a red flag — there's no real lap time to record for
    // those, and ClickHouse's lap_duration/date_start columns aren't
    // nullable, so we drop them here rather than writing garbage (e.g. 0)
    // that would skew averages and other aggregate queries downstream.
    const completeLaps = rawLaps.filter(
      (lap) => lap.lap_duration != null && lap.date_start != null,
    );
    console.log(
      `Filtered to ${completeLaps.length} complete laps ` +
        `(dropped ${rawLaps.length - completeLaps.length} in/out/incomplete laps)`,
    );

    const lapRecords: LapRecord[] = completeLaps.map((lap) => ({
      session_key: lap.session_key,
      driver_number: lap.driver_number,
      lap_number: lap.lap_number,
      lap_duration: lap.lap_duration as number,
      compound: compoundForLap(lap.driver_number, lap.lap_number),
      date_start: lap.date_start as string,
    }));

    // Batch the inserts rather than one client.insert() call for the whole
    // session: see BATCH_SIZE comment above for why.
    for (let i = 0; i < lapRecords.length; i += BATCH_SIZE) {
      const batch = lapRecords.slice(i, i + BATCH_SIZE);
      await clickhouseService.insertLaps(batch);
      console.log(
        `Inserted laps ${i + 1}-${i + batch.length} of ${lapRecords.length}`,
      );
    }

    console.log('Ingestion complete.');
  } finally {
    // Always close the Nest context (Mongo connection, ClickHouse client)
    // even if something above throws, so the script doesn't hang the
    // process on an open socket after failing.
    await app.close();
  }
}

main().catch((err) => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
