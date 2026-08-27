import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AppStateService } from '../core/app-state.service';
import { isJwtExpired } from './jwt-expiry.util';

const TOKEN_STORAGE_KEY = 'access_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  // Seeded synchronously from localStorage (not in an ngOnInit or an
  // effect) so the very first render already knows whether a token exists
  // — otherwise every refresh would briefly render as "logged out" before
  // anything had a chance to read storage.
  private readonly token = signal<string | null>(
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );

  // computed() derives from the token signal, so isLoggedIn updates
  // automatically whenever login()/logout() change it — nothing else has
  // to remember to keep the two in sync.
  readonly isLoggedIn = computed(() => this.token() !== null);

  constructor(
    private http: HttpClient,
    private appState: AppStateService,
  ) {
    // A token left in localStorage from a previous visit doesn't remove
    // itself just because time passed — catch that here, at startup,
    // rather than waiting for the first API call to bounce with a 401.
    // Routed through logout() so an expired session tears down the same
    // way an explicit logout does (token AND persisted app state both
    // cleared), instead of duplicating that cleanup here.
    const existingToken = this.token();
    if (existingToken && isJwtExpired(existingToken)) {
      this.logout();
    }
  }

  login(email: string, password: string): Observable<void> {
    return this.http
      .post<{ access_token: string }>(`${this.baseUrl}/login`, {
        email,
        password,
      })
      .pipe(
        tap((res) => this.setToken(res.access_token)),
        map(() => void 0),
      );
  }

  register(email: string, password: string): Observable<void> {
    return this.http
      .post<{ email: string }>(`${this.baseUrl}/register`, {
        email,
        password,
      })
      .pipe(map(() => void 0));
  }

  logout(): void {
    this.token.set(null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    // A logged-out (or expired-session) user shouldn't land back on
    // whatever year/session they were last looking at — that state
    // belongs to the session that just ended.
    this.appState.reset();
  }

  getToken(): string | null {
    return this.token();
  }

  private setToken(accessToken: string): void {
    this.token.set(accessToken);
    // Persist alongside the in-memory signal so a page refresh doesn't log
    // the user out — the signal alone only lives as long as the JS runtime.
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  }
}
