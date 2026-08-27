import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createClient, ClickHouseClient } from '@clickhouse/client';

export interface LapRecord {
  session_key: number;
  driver_number: number;
  lap_number: number;
  lap_duration: number; // seconds
  compound: string; // tire compound: SOFT / MEDIUM / HARD / etc
  date_start: string; // ISO timestamp
}

@Injectable()
export class ClickhouseService implements OnModuleInit, OnModuleDestroy {
  private client: ClickHouseClient;

  async onModuleInit() {
    this.client = createClient({
      url: process.env.CLICKHOUSE_URL || 'http://localhost:8123',
      username: process.env.CLICKHOUSE_USER || 'default',
      password: process.env.CLICKHOUSE_PASSWORD || '',
      database: process.env.CLICKHOUSE_DB || 'f1',
    });

    // Idempotent: safe to run every startup. MergeTree is the standard
    // ClickHouse table engine for this kind of append-heavy, time-ordered
    // data — ordering by (session_key, driver_number, lap_number) makes
    // per-driver, per-session lap queries fast.
    await this.client.command({
      query: `
        CREATE TABLE IF NOT EXISTS laps (
          session_key UInt32,
          driver_number UInt16,
          lap_number UInt16,
          lap_duration Float32,
          compound LowCardinality(String),
          date_start DateTime
        ) ENGINE = MergeTree()
        ORDER BY (session_key, driver_number, lap_number)
      `,
    });
  }

  async onModuleDestroy() {
    await this.client?.close();
  }

  // Batch insert — this is the whole point of using ClickHouse here.
  // Inserting one row at a time works but wastes ClickHouse's strength;
  // it's built to ingest large batches efficiently.
  async insertLaps(laps: LapRecord[]): Promise<void> {
    if (!laps.length) return;
    await this.client.insert({
      table: 'laps',
      values: laps,
      format: 'JSONEachRow',
    });
  }

  // Example analytical query: average lap time per driver for a session —
  // this kind of aggregation over large row counts is where ClickHouse's
  // columnar storage genuinely outperforms a row-based store like Postgres.
  async avgLapTimeByDriver(sessionKey: number) {
    const resultSet = await this.client.query({
      query: `
        SELECT driver_number, round(avg(lap_duration), 3) AS avg_lap
        FROM laps
        WHERE session_key = {sessionKey:UInt32}
        GROUP BY driver_number
        ORDER BY avg_lap ASC
      `,
      query_params: { sessionKey },
      format: 'JSONEachRow',
    });
    return resultSet.json();
  }

  // Per-driver standings for one session, fastest average lap first.
  //
  // - avg(lap_duration) / min(lap_duration) / count(*) all run in the same
  //   GROUP BY pass over the columnar data, so ClickHouse only scans the
  //   lap_duration/driver_number columns once for the whole aggregation —
  //   this is the kind of query columnar storage is built for.
  // - {sessionKey:UInt32} is a query parameter, not a string-interpolated
  //   value: ClickHouse substitutes it server-side after parsing the query,
  //   so a malicious sessionKey can't break out of the WHERE clause and
  //   inject SQL (the same reasoning as parameterized queries in Postgres).
  // - round(..., 3) formats avg_lap_time to 3 decimals directly in SQL,
  //   which is simpler and cheaper than rounding in application code after
  //   fetching every row.
  async getStandings(sessionKey: number) {
    const resultSet = await this.client.query({
      query: `
        SELECT
          driver_number,
          round(avg(lap_duration), 3) AS avg_lap_time,
          min(lap_duration) AS fastest_lap,
          count(*) AS total_laps
        FROM laps
        WHERE session_key = {sessionKey:UInt32}
        GROUP BY driver_number
        ORDER BY avg_lap_time ASC
      `,
      query_params: { sessionKey },
      format: 'JSONEachRow',
    });
    return resultSet.json();
  }
}
