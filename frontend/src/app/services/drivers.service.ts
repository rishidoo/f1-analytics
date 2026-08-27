import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Driver } from '../models/driver.model';

@Injectable({ providedIn: 'root' })
export class DriversService {
  // Base URL comes from environment.ts rather than being hardcoded here, so
  // switching to a deployed API only means editing one file (and swapping
  // in environment.ts at build time via angular.json's fileReplacements),
  // not hunting through every service for a literal URL.
  private readonly baseUrl = `${environment.apiBaseUrl}/drivers`;

  constructor(private http: HttpClient) {}

  getDrivers(): Observable<Driver[]> {
    return this.http.get<Driver[]>(this.baseUrl);
  }
}
