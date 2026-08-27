import { Injectable, signal } from '@angular/core';

const YEAR_STORAGE_KEY = 'app_state_selected_year';
const SESSION_STORAGE_KEY = 'app_state_last_session_key';

// Same 2023-2026 window enforced everywhere else in this app (backend's
// YearValidationPipe, SessionPickerComponent's year dropdown) — clamping
// the computed "current year" default into this range means a stale build
// still lands on a year the app actually supports.
const MIN_SUPPORTED_YEAR = 2023;
const MAX_SUPPORTED_YEAR = 2026;

function defaultYear(): number {
  const year = new Date().getFullYear();
  return Math.min(Math.max(year, MIN_SUPPORTED_YEAR), MAX_SUPPORTED_YEAR);
}

@Injectable({ providedIn: 'root' })
export class AppStateService {
  // Both seeded synchronously from localStorage (same reasoning as
  // AuthService's token signal) so the very first render already reflects
  // whatever was last picked, instead of flashing a default before a
  // lifecycle hook gets a chance to load it.
  readonly selectedYear = signal<number>(this.readYear());
  readonly lastSessionKey = signal<number | null>(this.readSessionKey());

  setSelectedYear(year: number): void {
    this.selectedYear.set(year);
    localStorage.setItem(YEAR_STORAGE_KEY, String(year));
  }

  setLastSessionKey(sessionKey: number): void {
    this.lastSessionKey.set(sessionKey);
    localStorage.setItem(SESSION_STORAGE_KEY, String(sessionKey));
  }

  // Torn down on logout and on finding an expired token at startup — NOT
  // on a plain refresh or in-app navigation, which instead just re-read
  // the persisted values above.
  reset(): void {
    this.selectedYear.set(defaultYear());
    this.lastSessionKey.set(null);
    localStorage.removeItem(YEAR_STORAGE_KEY);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }

  private readYear(): number {
    const parsed = Number(localStorage.getItem(YEAR_STORAGE_KEY));
    return Number.isInteger(parsed) && parsed > 0 ? parsed : defaultYear();
  }

  private readSessionKey(): number | null {
    const stored = localStorage.getItem(SESSION_STORAGE_KEY);
    if (stored === null) {
      return null;
    }
    const parsed = Number(stored);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
}
