import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SessionInfo } from '../models/session-info.model';

@Injectable({ providedIn: 'root' })
export class SessionInfoService {
  private readonly baseUrl = `${environment.apiBaseUrl}/sessions`;

  constructor(private http: HttpClient) {}

  getSessionInfo(sessionKey: number): Observable<SessionInfo> {
    return this.http.get<SessionInfo>(`${this.baseUrl}/${sessionKey}`);
  }
}
