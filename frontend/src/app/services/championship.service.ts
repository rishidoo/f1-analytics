import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DriverStanding, ConstructorStanding } from '../models/championship.model';

@Injectable({ providedIn: 'root' })
export class ChampionshipService {
  private readonly baseUrl = `${environment.apiBaseUrl}/championship`;

  constructor(private http: HttpClient) {}

  getDriverStandings(season: number): Observable<DriverStanding[]> {
    return this.http.get<DriverStanding[]>(`${this.baseUrl}/drivers/${season}`);
  }

  getConstructorStandings(season: number): Observable<ConstructorStanding[]> {
    return this.http.get<ConstructorStanding[]>(
      `${this.baseUrl}/constructors/${season}`,
    );
  }
}
