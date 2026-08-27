import { Injectable, NotFoundException } from '@nestjs/common';

const OPENF1_BASE = 'https://api.openf1.org/v1';

export interface SessionInfo {
  session_name: string;
  session_type: string;
  date_start: string;
  circuit_short_name: string;
  country_name: string;
}

export interface SessionSummary {
  session_key: number;
  session_name: string;
  session_type: string;
  date_start: string;
  circuit_short_name: string;
  country_name: string;
  meeting_key: number;
}

interface OpenF1Session {
  session_key: number;
  session_name: string;
  session_type: string;
  date_start: string;
  circuit_short_name: string;
  country_name: string;
  meeting_key: number;
}

@Injectable()
export class SessionsService {
  // No caching layer yet — every call hits OpenF1 fresh. This is a
  // low-traffic, rarely-changing lookup (one call per page view of the
  // standings/race-pace screen), so the extra round trip isn't worth the
  // complexity of a cache until it's actually shown to matter.
  async getSessionInfo(sessionKey: number): Promise<SessionInfo> {
    const res = await fetch(
      `${OPENF1_BASE}/sessions?session_key=${sessionKey}`,
    );
    if (!res.ok) {
      throw new Error(
        `OpenF1 sessions request failed: ${res.status} ${res.statusText}`,
      );
    }

    const sessions = (await res.json()) as OpenF1Session[];
    // /sessions?session_key=X returns an array (normally one entry for a
    // valid key). Treat an empty array as "no such session" rather than
    // returning an object full of undefined fields to the client.
    const session = sessions[0];
    if (!session) {
      throw new NotFoundException(
        `No session found for session_key=${sessionKey}`,
      );
    }

    return {
      session_name: session.session_name,
      session_type: session.session_type,
      date_start: session.date_start,
      circuit_short_name: session.circuit_short_name,
      country_name: session.country_name,
    };
  }

  // Powers the "browse races" picker: list every session in a given season
  // so the frontend can offer a dropdown instead of requiring a
  // hardcoded/memorized session_key.
  async getSessionsByYear(year: number): Promise<SessionSummary[]> {
    const res = await fetch(`${OPENF1_BASE}/sessions?year=${year}`);
    if (!res.ok) {
      throw new Error(
        `OpenF1 sessions request failed: ${res.status} ${res.statusText}`,
      );
    }

    const sessions = (await res.json()) as OpenF1Session[];

    // Most-recent-first: the current season's races are what someone
    // browsing this year is almost always looking for, so surfacing them
    // at the top saves scrolling past a season's worth of older rounds.
    return sessions
      .map((session) => ({
        session_key: session.session_key,
        session_name: session.session_name,
        session_type: session.session_type,
        date_start: session.date_start,
        circuit_short_name: session.circuit_short_name,
        country_name: session.country_name,
        meeting_key: session.meeting_key,
      }))
      .sort((a, b) => (a.date_start < b.date_start ? 1 : -1));
  }
}
