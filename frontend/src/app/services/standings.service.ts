import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Standing } from '../models/standing.model';

@Injectable({ providedIn: 'root' })
export class StandingsService {
  private readonly baseUrl = `${environment.apiBaseUrl}/standings`;

  constructor(private http: HttpClient) {}

  // The backend already returns rows sorted fastest-average-first (ORDER BY
  // avg_lap_time ASC in the ClickHouse query) — we display them in that
  // order as-is rather than re-sorting client-side.
  getStandings(sessionKey: number): Observable<Standing[]> {
    return this.http.get<Standing[]>(`${this.baseUrl}/${sessionKey}`);
  }
}
