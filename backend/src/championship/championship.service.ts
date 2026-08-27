import { Injectable } from '@nestjs/common';

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1';

export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driverName: string;
  driverCode: string | null;
  constructorName: string;
}

export interface ConstructorStanding {
  position: number;
  points: number;
  wins: number;
  constructorName: string;
  nationality: string;
}

interface JolpicaDriver {
  givenName: string;
  familyName: string;
  code?: string;
}

interface JolpicaConstructorRef {
  name: string;
}

interface JolpicaDriverStandingEntry {
  position: string;
  points: string;
  wins: string;
  Driver: JolpicaDriver;
  Constructors: JolpicaConstructorRef[];
}

interface JolpicaConstructorEntry {
  name: string;
  nationality: string;
}

interface JolpicaConstructorStandingEntry {
  position: string;
  points: string;
  wins: string;
  Constructor: JolpicaConstructorEntry;
}

interface JolpicaDriverStandingsResponse {
  MRData: {
    StandingsTable: {
      StandingsLists: Array<{ DriverStandings: JolpicaDriverStandingEntry[] }>;
    };
  };
}

interface JolpicaConstructorStandingsResponse {
  MRData: {
    StandingsTable: {
      StandingsLists: Array<{
        ConstructorStandings: JolpicaConstructorStandingEntry[];
      }>;
    };
  };
}

@Injectable()
export class ChampionshipService {
  async getDriverStandings(season: number): Promise<DriverStanding[]> {
    // Jolpica endpoints accept EITHER a trailing slash OR .json, never
    // both — "/driverstandings/.json" 404s.
    const res = await fetch(`${JOLPICA_BASE}/${season}/driverstandings.json`);
    if (!res.ok) {
      throw new Error(
        `Jolpica driver standings request failed: ${res.status} ${res.statusText}`,
      );
    }

    const data = (await res.json()) as JolpicaDriverStandingsResponse;
    const standingsList = data.MRData.StandingsTable.StandingsLists[0];
    // A season with no results yet (e.g. it hasn't started) comes back with
    // an empty StandingsLists array rather than an error — treat that as
    // "no standings yet" rather than crashing on StandingsLists[0] being
    // undefined.
    if (!standingsList) {
      return [];
    }

    return standingsList.DriverStandings.map((entry) => ({
      position: Number(entry.position),
      points: Number(entry.points),
      wins: Number(entry.wins),
      driverName: `${entry.Driver.givenName} ${entry.Driver.familyName}`,
      driverCode: entry.Driver.code ?? null,
      // Constructors is a plural array, not a singular object — a driver
      // who was mid-season-swapped has more than one entry. We take the
      // first (index 0), matching how Jolpica orders it for a standings
      // snapshot.
      constructorName: entry.Constructors[0]?.name ?? 'Unknown',
    }));
  }

  async getConstructorStandings(season: number): Promise<ConstructorStanding[]> {
    const res = await fetch(
      `${JOLPICA_BASE}/${season}/constructorstandings.json`,
    );
    if (!res.ok) {
      throw new Error(
        `Jolpica constructor standings request failed: ${res.status} ${res.statusText}`,
      );
    }

    const data = (await res.json()) as JolpicaConstructorStandingsResponse;
    const standingsList = data.MRData.StandingsTable.StandingsLists[0];
    if (!standingsList) {
      return [];
    }

    return standingsList.ConstructorStandings.map((entry) => ({
      position: Number(entry.position),
      points: Number(entry.points),
      wins: Number(entry.wins),
      constructorName: entry.Constructor.name,
      nationality: entry.Constructor.nationality,
    }));
  }
}
