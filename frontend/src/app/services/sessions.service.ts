import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SessionSummary } from '../models/session-summary.model';

@Injectable({ providedIn: 'root' })
export class SessionsService {
  private readonly baseUrl = `${environment.apiBaseUrl}/sessions`;

  constructor(private http: HttpClient) {}

  getSessionsByYear(year: number): Observable<SessionSummary[]> {
    const params = new HttpParams().set('year', year);
    return this.http.get<SessionSummary[]>(this.baseUrl, { params });
  }
}
